
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: Request) {
    console.log('--- Petición recibida en /api/create-establishment ---');
    try {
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
        
        // --- Validación de campos básicos ---
        if (!email || !password || !establishmentName || !nombres || !apellidos) {
            return NextResponse.json({ error: 'Los campos de correo, contraseña, nombre del propietario y nombre de la barbería son obligatorios.' }, { status: 400 });
        }
        if (password.length < 6) {
            return NextResponse.json({ error: 'La contraseña debe tener al menos 6 caracteres.' }, { status: 400 });
        }
        
        let newUserId: string | undefined = undefined;

        // --- Step 1: Create Auth User ---
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email,
            password,
            email_confirm: true, // Auto-confirm for simplicity
            user_metadata: {
                first_name: nombres,
                last_name: apellidos,
            }
        });

        if (authError) {
            console.error('Error creating auth user:', authError);
            return NextResponse.json({ error: `Error al crear el usuario de autenticación: ${authError.message}` }, { status: 500 });
        }
        
        if (!authData.user) {
            return NextResponse.json({ error: 'No se pudo crear el usuario en el sistema de autenticación.' }, { status: 500 });
        }
        
        newUserId = authData.user.id;
        
        // --- Step 2: Create Establishment ---
        const { data: establishmentData, error: establishmentError } = await supabaseAdmin
            .from('establishments')
            .insert({
                name: establishmentName,
                address: direccion,
                slogan: slogan || null,
                description: descripcion || null,
                logo_url: logo_url || null,
                owner_id: newUserId,
                phone: telefono || null,
                dni: identificacion || null,
            })
            .select()
            .single();

        if (establishmentError) {
            console.error('Error inserting into establishments:', establishmentError);
            // Cleanup created auth user
            if (newUserId) await supabaseAdmin.auth.admin.deleteUser(newUserId);
            return NextResponse.json({ error: `Error al registrar el establecimiento: ${establishmentError.message}` }, { status: 500 });
        }

        // --- Step 3: Insert into public.users to link user with role/establishment ---
        // For a new owner, we can assign a default "Owner" or "Admin" role.
        // Let's assume an "Administrador" role with a known ID exists for new signups.
        // This is a placeholder. You might need to fetch this role dynamically.
        const OWNER_ROLE_ID = '33189912-2580-4927-9615-4303b604e335';
        
        const { error: publicUserError } = await supabaseAdmin
            .from('users')
            .insert({
                id: newUserId,
                establishment_id: establishmentData.id,
                role_id: OWNER_ROLE_ID, // Assigning a default owner role
            });
            
        if (publicUserError) {
            console.error('Error inserting into public.users:', publicUserError);
            // Cleanup auth user and establishment
            if (newUserId) await supabaseAdmin.auth.admin.deleteUser(newUserId);
            // Supabase doesn't easily cascade delete establishments, but this is critical for cleanup.
            // await supabaseAdmin.from('establishments').delete().eq('id', establishmentData.id);
            return NextResponse.json({ error: `Error al asignar rol al usuario: ${publicUserError.message}` }, { status: 500 });
        }

        return NextResponse.json({ 
            message: '¡Cuenta y establecimiento creados exitosamente!', 
            data: { userId: newUserId, establishmentId: establishmentData.id } 
        }, { status: 201 });

    } catch (error: any) {
        console.error('Error global en API /api/create-establishment:', error);
        return NextResponse.json({ error: 'Error interno del servidor inesperado.', details: error.message }, { status: 500 });
    }
}
