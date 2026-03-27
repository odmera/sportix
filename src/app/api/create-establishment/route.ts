
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: Request) {
    console.log('--- Iniciando creación de Club y Equipos ---');
    try {
        const body = await req.json();
        const { club, admin, teams } = body;

        // Validaciones básicas
        if (!admin?.email || !admin?.password || !club?.name || !admin?.fullName) {
            return NextResponse.json({ error: 'Faltan datos obligatorios (Email, Password, Nombre del Club).' }, { status: 400 });
        }

        let newUserId: string | null = null;
        let newEstablishmentId: string | null = null;
        let newRoleId: string | null = null;

        // --- Step 1: Create Auth User ---
        console.log('Paso 1: Creando usuario administrador...');
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email: admin.email,
            password: admin.password,
            email_confirm: true,
        });

        if (authError) throw new Error(`Error Auth: ${authError.message}`);
        newUserId = authData.user!.id;

        // --- Step 2: Create Establishment (Club) ---
        console.log('Paso 2: Creando registro del Club...');
        const { data: establishmentData, error: establishmentError } = await supabaseAdmin
            .from('establishments')
            .insert({
                name: club.name,
                short_name: club.shortName || null,
                description: club.description || null,
                primary_color: club.identityColor || '180 100% 25.1%',
                foundation_year: club.foundationYear ? parseInt(club.foundationYear) : null,
                instagram_url: club.socials?.instagram || null,
                facebook_url: club.socials?.facebook || null,
                is_active: club.isActive,
                user_id: newUserId,
                owner_first_name: admin.fullName.split(' ')[0],
                owner_last_name: admin.fullName.split(' ').slice(1).join(' '),
                owner_phone: admin.phone || null,
                owner_identification: admin.idNumber || null,
            })
            .select('id')
            .single();

        if (establishmentError) throw new Error(`Error DB Club: ${establishmentError.message}`);
        newEstablishmentId = establishmentData.id;

        // --- Step 3: Create Default "Administrador" Role ---
        console.log('Paso 3: Creando rol Administrador...');
        const { data: roleData, error: roleError } = await supabaseAdmin
            .from('roles')
            .insert({
                name: 'Administrador',
                establishment_id: newEstablishmentId,
                enabled: true
            })
            .select('id')
            .single();

        if (roleError) throw new Error(`Error DB Role: ${roleError.message}`);
        newRoleId = roleData.id;

        // --- Step 4: Assign Permissions ---
        console.log('Paso 4: Asignando permisos...');
        const { data: allPermissions } = await supabaseAdmin.from('permissions').select('id, path');
        if (allPermissions) {
            const permsToAssign = allPermissions
                .filter(p => p.path !== '/dashboard/negocios') // Evitar acceso a gestión global de clubes
                .map(p => ({
                    role_id: newRoleId,
                    permission_id: p.id,
                }));
            await supabaseAdmin.from('role_permissions').insert(permsToAssign);
        }

        // --- Step 5: Link User to Club and Role ---
        console.log('Paso 5: Vinculando usuario...');
        await supabaseAdmin.from('team_users').insert({
            id: newUserId,
            establishment_id: newEstablishmentId,
            role_id: newRoleId,
        });

        // --- Step 6: Create Team Member (Owner) ---
        console.log('Paso 6: Registrando administrador como miembro...');
        await supabaseAdmin.from('team_members').insert({
            first_name: admin.fullName.split(' ')[0],
            last_name: admin.fullName.split(' ').slice(1).join(' '),
            email: admin.email,
            phone: admin.phone || null,
            member_function: 'PERSONAL_ADMINISTRATIVO',
            establishment_id: newEstablishmentId,
            user_id: newUserId,
            enabled: true,
        });

        // --- Step 7: Create Club Teams ---
        if (teams && Array.isArray(teams) && teams.length > 0) {
            console.log(`Paso 7: Creando ${teams.length} equipos...`);
            const teamsToInsert = teams.map(t => ({
                name: t.name,
                category: t.category,
                level: t.level,
                age_category: t.ageCategory,
                identity_color: t.identityColor,
                establishment_id: newEstablishmentId
            }));
            const { error: teamsError } = await supabaseAdmin.from('teams').insert(teamsToInsert);
            if (teamsError) console.error('Error al insertar equipos:', teamsError.message);
        }

        return NextResponse.json({ 
            message: 'Club, administrador y equipos creados exitosamente.',
            data: { userId: newUserId, clubId: newEstablishmentId } 
        }, { status: 201 });

    } catch (error: any) {
        console.error('Error en API create-establishment:', error.message);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
