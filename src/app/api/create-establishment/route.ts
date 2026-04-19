import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';

export async function POST(req: Request) {
    console.log('--- Iniciando creación de Ecosistema Deportivo ---');
    try {
        const body = await req.json();
        const { club, admin, teams } = body;

        if (!admin?.email || !admin?.password || !club?.name || !admin?.fullName) {
            return NextResponse.json({ error: 'Faltan datos obligatorios.' }, { status: 400 });
        }

        let newUserId: string | null = null;
        let newClubId: string | null = null;

        // 1. Create Auth User
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email: admin.email,
            password: admin.password,
            email_confirm: true,
        });

        if (authError) throw new Error(`Error Auth: ${authError.message}`);
        newUserId = authData.user!.id;

        // 2. Create Club
        const { data: clubData, error: clubError } = await supabaseAdmin
            .from('clubs')
            .insert({
                name: club.name,
                short_name: club.shortName || null,
                description: club.description || null,
                primary_color: club.identityColor || '180 100% 25.1%',
                logo_url: club.logoUrl || null,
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

        if (clubError) throw new Error(`Error DB Club: ${clubError.message}`);
        newClubId = clubData.id;

        // 3. Create Default Roles
        const defaultRoles = [
            { name: 'Fundador', club_id: newClubId, enabled: true },
            { name: 'Administrador', club_id: newClubId, enabled: true },
            { name: 'Entrenador', club_id: newClubId, enabled: true }
        ];

        const { data: createdRoles, error: rolesError } = await supabaseAdmin
            .from('roles')
            .insert(defaultRoles)
            .select();

        if (rolesError) throw new Error(`Error creando roles: ${rolesError.message}`);

        const roleFundador = createdRoles.find(r => r.name === 'Fundador');
        const roleAdmin = createdRoles.find(r => r.name === 'Administrador');
        const roleEntrenador = createdRoles.find(r => r.name === 'Entrenador');

        // 4. Assign Permissions
        const { data: allPermissions } = await supabaseAdmin.from('permissions').select('id, path');
        
        if (allPermissions && allPermissions.length > 0) {
            const rolePerms = [];

            // Fundador y Administrador: Todos los permisos EXCEPTO la administración global
            const standardPermissions = allPermissions.filter(p => p.path !== '/dashboard/negocios');

            standardPermissions.forEach(p => {
                rolePerms.push({ role_id: roleFundador.id, permission_id: p.id });
                rolePerms.push({ role_id: roleAdmin.id, permission_id: p.id });
            });

            // Entrenador: Solo gestión deportiva básica
            const coachPaths = ['/dashboard', '/dashboard/jugadores', '/dashboard/convocatorias', '/dashboard/partidos'];
            allPermissions.filter(p => coachPaths.includes(p.path)).forEach(p => {
                rolePerms.push({ role_id: roleEntrenador.id, permission_id: p.id });
            });

            await supabaseAdmin.from('role_permissions').insert(rolePerms);
        }

        // 5. Link User to Club and Role (Fundador)
        await supabaseAdmin.from('club_users').insert({
            id: newUserId,
            club_id: newClubId,
            role_id: roleFundador.id,
        });

        // 6. Create Club Member (Owner record)
        await supabaseAdmin.from('club_members').insert({
            first_name: admin.fullName.split(' ')[0],
            last_name: admin.fullName.split(' ').slice(1).join(' '),
            email: admin.email,
            phone: admin.phone || null,
            member_function: 'PERSONAL_ADMINISTRATIVO',
            club_id: newClubId,
            user_id: newUserId,
            enabled: true,
        });

        // 7. Create Club Teams
        if (teams && Array.isArray(teams) && teams.length > 0) {
            const teamsToInsert = teams.map(t => ({
                name: t.name,
                category: t.category,
                level: t.level,
                age_category: t.age_category || t.ageCategory,
                identity_color: t.identity_color || t.identityColor,
                logo_url: t.logo_url || null,
                club_id: newClubId
            }));
            await supabaseAdmin.from('teams').insert(teamsToInsert);
        }

        return NextResponse.json({ 
            message: 'Ecosistema creado exitosamente.',
            data: { userId: newUserId, clubId: newClubId } 
        }, { status: 201 });

    } catch (error: any) {
        console.error('Error global:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}