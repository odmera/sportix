import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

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
            clubId 
        } = await req.json();
        
        if (!firstName || !lastName || !email || !member_function || !clubId) {
            return NextResponse.json({ error: 'Faltan campos obligatorios.' }, { status: 400 });
        }

        let userId: string | undefined = undefined;

        // --- Step 1: Create Auth User if requested ---
        if (shouldCreateUser) {
            if (!password || !roleId) {
                return NextResponse.json({ error: 'La contraseña y el rol son obligatorios para crear un usuario.' }, { status: 400 });
            }

            const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
                email,
                password,
                email_confirm: true,
            });

            if (authError) {
                console.error('Error creating auth user:', authError);
                return NextResponse.json({ error: `Error al crear el usuario de autenticación: ${authError.message}` }, { status: 500 });
            }

            if (!authData.user) {
                return NextResponse.json({ error: 'No se pudo crear el usuario en el sistema de autenticación.' }, { status: 500 });
            }
            
            userId = authData.user.id;

            // --- Step 2: Insert into public.team_users table ---
            const { error: publicUserError } = await supabaseAdmin
                .from('team_users')
                .insert({
                    id: userId,
                    club_id: clubId,
                    role_id: roleId,
                });
            
            if (publicUserError) {
                console.error('Error inserting into public.team_users:', publicUserError);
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
                club_id: clubId,
                user_id: userId,
            })
            .select()
            .single();
        
        if (teamMemberError) {
            console.error('Error inserting into team_members:', teamMemberError);
            if (userId) {
                await supabaseAdmin.auth.admin.deleteUser(userId);
            }
            return NextResponse.json({ error: `Error al registrar el miembro del equipo: ${teamMemberError.message}` }, { status: 500 });
        }

        return NextResponse.json({ message: 'Miembro creado exitosamente', data: teamMemberData }, { status: 201 });
    } catch (error: any) {
        console.error('Error global en API /api/create-member:', error);
        return NextResponse.json({ error: 'Error interno del servidor inesperado.', details: error.message }, { status: 500 });
    }
}
