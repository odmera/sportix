
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';

export async function POST(request: Request) {
    const { 
        correo: email, 
        contrasena: password, 
        nombres: ownerFirstName, 
        apellidos: ownerLastName,
        nombre: establishmentName,
        direccion,
        slogan,
        descripcion,
        imagen: logo_url,
        identificacion: owner_identification,
        telefono: owner_phone
    } = await request.json();

    // 1. Create the user in Supabase Auth.
    // The trigger 'on_auth_user_created' will automatically create a corresponding entry in 'public.users'.
    const { data: authData, error: authError } = await supabaseAdmin.auth.signUp({ 
        email, 
        password,
        options: {
            data: {
                // This data is for our reference, but we will set it explicitly on the user record later
                first_name: ownerFirstName,
                last_name: ownerLastName,
            }
        }
    });

    if (authError || !authData.user) {
        console.error('Auth Error:', authError);
        return NextResponse.json({ error: `Error en el registro de usuario: ${authError?.message}` }, { status: 400 });
    }

    const userId = authData.user.id;

    // 2. Insert the establishment data
    const { data: establishment, error: establishmentError } = await supabaseAdmin
        .from('establishments')
        .insert({
            owner_id: userId,
            name: establishmentName,
            address: direccion,
            slogan: slogan,
            description: descripcion,
            logo_url: logo_url,
            owner_first_name: ownerFirstName,
            owner_last_name: ownerLastName,
            owner_identification: owner_identification,
            owner_phone: owner_phone,
        })
        .select()
        .single();
    
    if (establishmentError || !establishment) {
        console.error('Establishment Error:', establishmentError);
        return NextResponse.json({ error: `Error al guardar el establecimiento: ${establishmentError?.message}` }, { status: 500 });
    }

    // 3. Fetch all permissions except for '/dashboard/negocios'
    const { data: permissions, error: permissionsError } = await supabaseAdmin
        .from('permissions')
        .select('id')
        .neq('path', '/dashboard/negocios');
    
    if (permissionsError) {
        console.error('Permissions Error:', permissionsError);
        return NextResponse.json({ error: "Error de configuración: No se pudieron obtener los permisos para el rol inicial." }, { status: 500 });
    }

    // 4. Create the 'Administrador' role
    const { data: adminRole, error: roleError } = await supabaseAdmin
        .from('roles')
        .insert({
            name: 'Administrador',
            establishment_id: establishment.id,
        })
        .select()
        .single();

    if (roleError || !adminRole) {
        console.error('Role Error:', roleError);
        return NextResponse.json({ error: "Error de configuración: No se pudo crear el rol de Administrador." }, { status: 500 });
    }

    // 5. Link role to permissions
    const rolePermissions = permissions.map(p => ({
        role_id: adminRole.id,
        permission_id: p.id,
    }));
    
    const { error: rolePermissionsError } = await supabaseAdmin
        .from('role_permissions')
        .insert(rolePermissions);

    if (rolePermissionsError) {
        console.error('Role Permissions Error:', rolePermissionsError);
        return NextResponse.json({ error: "Error de configuración: No se pudieron asignar los permisos al rol de Administrador." }, { status: 500 });
    }
    
    // 6. Associate the new user with the establishment, role, and names by UPDATING the record created by the trigger.
    const { error: updateUserError } = await supabaseAdmin
        .from('users')
        .update({
            establishment_id: establishment.id,
            role_id: adminRole.id,
            first_name: ownerFirstName,
            last_name: ownerLastName,
        })
        .eq('id', userId);
        
    if (updateUserError) {
        console.error('Update User Error:', updateUserError);
        return NextResponse.json({ error: `Error de configuración de usuario: ${updateUserError.message}` }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Establecimiento y usuario creados exitosamente" });
}
