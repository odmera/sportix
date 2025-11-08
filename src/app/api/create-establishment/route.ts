
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: Request) {
    console.log('--- Petición recibida en /api/create-establishment ---');
    const body = await req.json();
    const {
        nombres,
        apellidos,
        identificacion,
        telefono,
        correo: email,
        contrasena: password,
        nombre: establishmentName,
        direccion,
        slogan,
        descripcion,
        imagen: logo_url
    } = body;

    if (!email || !password || !establishmentName || !nombres || !apellidos) {
        return NextResponse.json({ error: 'Los campos de correo, contraseña, nombre del propietario y nombre de la barbería son obligatorios.' }, { status: 400 });
    }
    if (password.length < 6) {
        return NextResponse.json({ error: 'La contraseña debe tener al menos 6 caracteres.' }, { status: 400 });
    }

    let newUserId: string | null = null;
    let newEstablishmentId: string | null = null;
    let newRoleId: string | null = null;

    try {
        // --- Step 0: Ensure vouchers table is in publication for realtime ---
        // This is a bit of a hack, but it ensures the setting is applied.
        // We run it here as this endpoint is used for setup.
        const { error: publicationError } = await supabaseAdmin.rpc('execute_sql', {
            sql: 'ALTER PUBLICATION supabase_realtime ADD TABLE vouchers;'
        });
        // We don't throw an error if it fails, as it might fail if the table is already in the publication.
        if (publicationError) console.warn('Warning: Could not add vouchers to publication (may already exist):', publicationError.message);


        // --- Step 1: Create Auth User ---
        console.log('Paso 1: Creando usuario de autenticación...');
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
        });

        if (authError) throw new Error(`Error al crear usuario de autenticación: ${authError.message}`);
        if (!authData.user) throw new Error('No se pudo crear el usuario en el sistema de autenticación.');
        
        newUserId = authData.user.id;
        console.log(`Usuario de autenticación creado con ID: ${newUserId}`);
        
        // --- Step 2: Create Establishment ---
        console.log('Paso 2: Creando establecimiento...');
        const { data: establishmentData, error: establishmentError } = await supabaseAdmin
            .from('establishments')
            .insert({
                name: establishmentName,
                address: direccion,
                slogan: slogan || null,
                description: descripcion || null,
                logo_url: logo_url || null,
                user_id: newUserId,
                owner_phone: telefono || null,
                owner_identification: identificacion || null,
                owner_first_name: nombres || null,
                owner_last_name: apellidos || null,
            })
            .select('id')
            .single();

        if (establishmentError) throw new Error(`Error al registrar el establecimiento: ${establishmentError.message}`);
        if (!establishmentData) throw new Error('No se pudo obtener el ID del establecimiento creado.');
        newEstablishmentId = establishmentData.id;
        console.log(`Establecimiento creado con ID: ${newEstablishmentId}`);

        // --- Step 3: Create a default "Administrador" Role for the new establishment ---
        console.log('Paso 3: Creando rol por defecto "Administrador"...');
        const { data: roleData, error: roleError } = await supabaseAdmin
            .from('roles')
            .insert({
                name: 'Administrador',
                establishment_id: newEstablishmentId,
                enabled: true
            })
            .select('id')
            .single();

        if (roleError) throw new Error(`Error al crear el rol por defecto: ${roleError.message}`);
        if (!roleData) throw new Error('No se pudo obtener el ID del rol creado.');
        newRoleId = roleData.id;
        console.log(`Rol creado con ID: ${newRoleId}`);

        // --- Step 4: Assign all permissions except '/dashboard/negocios' to this new role ---
        console.log('Paso 4: Asignando permisos al nuevo rol...');
        const { data: allPermissions, error: permissionsError } = await supabaseAdmin
            .from('permissions')
            .select('id, path');

        if (permissionsError) throw new Error(`Error al obtener los permisos del sistema: ${permissionsError.message}`);

        const permissionsToAssign = allPermissions
            .filter(p => p.path !== '/dashboard/negocios')
            .map(p => ({
                role_id: newRoleId,
                permission_id: p.id,
            }));

        if (permissionsToAssign.length > 0) {
            const { error: rolePermsError } = await supabaseAdmin
                .from('role_permissions')
                .insert(permissionsToAssign);
            if (rolePermsError) throw new Error(`Error al asignar permisos al rol: ${rolePermsError.message}`);
        }
        console.log(`${permissionsToAssign.length} permisos asignados.`);

        // --- Step 5: Insertar en public.team_users---
        console.log('Paso 5: Creando perfil de usuario en public.team_users...');
        const { error: publicUserInsertError } = await supabaseAdmin
            .from('team_users')
            .insert({
                id: newUserId, // FK a auth.users
                establishment_id: newEstablishmentId, // FK a establishments
                role_id: newRoleId, // FK a roles
            });
        if (publicUserInsertError) throw new Error(`Error al crear perfil de usuario: ${publicUserInsertError.message}`);
        console.log('Perfil public.team_users creado.');

        // --- Step 6: Create a team member entry for the owner ---
        console.log('Paso 6: Registrando propietario como miembro del equipo...');
        const { error: teamMemberError } = await supabaseAdmin
            .from('team_members')
            .insert({
                first_name: nombres,
                last_name: apellidos,
                email,
                phone: telefono || null,
                member_function: 'PERSONAL_ADMINISTRATIVO',
                establishment_id: newEstablishmentId,
                user_id: newUserId,
                enabled: true,
            });

        if (teamMemberError) throw new Error(`Error al registrar al propietario como miembro del equipo: ${teamMemberError.message}`);
        console.log('Propietario registrado como miembro del equipo.');

        // --- All steps successful ---
        console.log('--- Proceso de creación completado exitosamente ---');
        return NextResponse.json({ 
            message: '¡Cuenta y establecimiento creados exitosamente!', 
            data: { userId: newUserId, establishmentId: newEstablishmentId } 
        }, { status: 201 });

    } catch (error: any) {
        console.error('Error durante el proceso de creación:', error.message);
        
        // --- Cleanup logic in case of failure ---
        if (newUserId) {
            console.log(`Iniciando limpieza para el usuario ${newUserId}...`);
            await supabaseAdmin.auth.admin.deleteUser(newUserId);
            console.log('Usuario de autenticación eliminado (cascadas deberían limpiar public.team_users, team_members, etc).');
        }
         if (newEstablishmentId) {
             // Deleting the establishment should cascade to roles if set up correctly.
            await supabaseAdmin.from('establishments').delete().eq('id', newEstablishmentId);
            console.log('Establecimiento y roles asociados eliminados.');
        }

        return NextResponse.json({ error: 'Error interno del servidor.', details: error.message }, { status: 500 });
    }
}
