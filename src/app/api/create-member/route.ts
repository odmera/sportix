
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// WARNING: Hardcoding keys is a security risk. This is for temporary testing only.
// This should be replaced with environment variables in a real application.
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJnZXJjdHhwZmNza2RpZ3lzYnh1Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDU0NTU1OCwiZXhwIjoyMDc2MTIxNTU4fQ.mMkYZIEgJUb23nD441htLk-MSF2Wp92rMjOFNkN5R-U"
);


export async function POST(req: Request) {
    console.log('--- Petición recibida en /api/create-member ---');
    try {
        const { 
            firstName, 
            lastName, 
            email, 
            phone, 
            function: member_function, 
            shouldCreateUser, 
            password, 
            roleId, 
            establishmentId 
        } = await req.json();
        
        if (!firstName || !lastName || !email || !member_function || !establishmentId) {
            return NextResponse.json({ error: 'Faltan campos obligatorios.' }, { status: 400 });
        }

        let userId: string | undefined = undefined;

        // --- Step 1: Create Auth User if requested ---
        if (shouldCreateUser) {
            if (!password || !roleId) {
                return NextResponse.json({ error: 'La contraseña y el rol son obligatorios para crear un usuario.' }, { status: 400 });
            }

            const { data: authData, error: authError } = await supabaseAdmin.auth.createUser({
                email,
                password,
                email_confirm: true, // Auto-confirm user for simplicity
            });

            if (authError) {
                console.error('Error creating auth user:', authError);
                return NextResponse.json({ error: `Error al crear el usuario de autenticación: ${authError.message}` }, { status: 500 });
            }

            if (!authData.user) {
                return NextResponse.json({ error: 'No se pudo crear el usuario en el sistema de autenticación.' }, { status: 500 });
            }
            
            userId = authData.user.id;

            // --- Step 2: Insert into public.users table ---
            const { error: publicUserError } = await supabaseAdmin
                .from('users')
                .insert({
                    id: userId,
                    establishment_id: establishmentId,
                    role_id: roleId,
                });
            
            if (publicUserError) {
                console.error('Error inserting into public.users:', publicUserError);
                // Attempt to clean up the created auth user to avoid orphans
                await supabaseAdmin.auth.admin.deleteUser(userId);
                return NextResponse.json({ error: `Error al registrar los datos del usuario: ${publicUserError.message}` }, { status: 500 });
            }
        }

        // --- Step 3: Insert into team_members table ---
        const { data: teamMemberData, error: teamMemberError } = await supabaseAdmin
            .from('team_members')
            .insert({
                first_name: firstName,
                last_name: lastName,
                email,
                phone: phone || null,
                member_function: member_function,
                establishment_id: establishmentId,
                user_id: userId, // This will be the new user's ID or undefined
                role_id: roleId || null,
            })
            .select()
            .single();
        
        if (teamMemberError) {
            console.error('Error inserting into team_members:', teamMemberError);
            // If user creation was part of this, we should clean it up
            if (userId) {
                await supabaseAdmin.auth.admin.deleteUser(userId);
                // The insert into `users` will cascade delete, hopefully. If not, more cleanup is needed.
            }
            return NextResponse.json({ error: `Error al registrar el miembro del equipo: ${teamMemberError.message}` }, { status: 500 });
        }

        return NextResponse.json({ message: 'Miembro creado exitosamente', data: teamMemberData }, { status: 201 });
    } catch (error: any) {
        console.error('Error global en API /api/create-member:', error);
        console.error('Error completo:', error);
        
        // Error común: JSON inválido
        if (error.name === 'SyntaxError') {
            return NextResponse.json({ error: 'El cuerpo de la solicitud (body) no es un JSON válido.' }, { status: 400 });
        }
        
        // Cualquier otro error inesperado
        return NextResponse.json({ error: 'Error interno del servidor inesperado.', details: error.message }, { status: 500 });
    }
}
