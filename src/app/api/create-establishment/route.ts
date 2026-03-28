
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: Request) {
    console.log('--- Iniciando creación de Club y Equipos ---');
    try {
        const body = await req.json();
        const { club, admin, teams } = body;

        if (!admin?.email || !admin?.password || !club?.name || !admin?.fullName) {
            return NextResponse.json({ error: 'Faltan datos obligatorios.' }, { status: 400 });
        }

        let newUserId: string | null = null;
        let newEstablishmentId: string | null = null;
        let newRoleId: string | null = null;

        // 1. Create Auth User
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email: admin.email,
            password: admin.password,
            email_confirm: true,
        });

        if (authError) throw new Error(`Error Auth: ${authError.message}`);
        newUserId = authData.user!.id;

        // 2. Create Establishment (Club)
        const { data: estData, error: estError } = await supabaseAdmin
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

        if (estError) throw new Error(`Error DB Establishment: ${estError.message}`);
        newEstablishmentId = estData.id;

        // 3. Create Default "Administrador" Role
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

        // 4. Assign Permissions
        const { data: allPermissions } = await supabaseAdmin.from('permissions').select('id');
        if (allPermissions) {
            const permsToAssign = allPermissions.map(p => ({
                role_id: newRoleId,
                permission_id: p.id,
            }));
            await supabaseAdmin.from('role_permissions').insert(permsToAssign);
        }

        // 5. Link User to Establishment and Role
        await supabaseAdmin.from('team_users').insert({
            id: newUserId,
            establishment_id: newEstablishmentId,
            role_id: newRoleId,
        });

        // 6. Create Team Member (Owner)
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

        // 7. Create Club Teams
        if (teams && Array.isArray(teams) && teams.length > 0) {
            const teamsToInsert = teams.map(t => ({
                name: t.name,
                category: t.category,
                level: t.level,
                age_category: t.ageCategory,
                identity_color: t.identityColor,
                establishment_id: newEstablishmentId
            }));
            await supabaseAdmin.from('teams').insert(teamsToInsert);
        }

        return NextResponse.json({ 
            message: 'Club y equipos creados exitosamente.',
            data: { userId: newUserId, establishmentId: newEstablishmentId } 
        }, { status: 201 });

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
