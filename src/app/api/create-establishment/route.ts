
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

    const { error } = await supabaseAdmin.rpc('create_establishment_with_owner', {
        p_email: email,
        p_password: password,
        p_owner_first_name: ownerFirstName,
        p_owner_last_name: ownerLastName,
        p_owner_identification: owner_identification,
        p_owner_phone: owner_phone,
        p_establishment_name: establishmentName,
        p_address: direccion,
        p_slogan: slogan,
        p_description: descripcion,
        p_logo_url: logo_url
    });

    if (error) {
        console.error('Error calling stored procedure:', error);
        return NextResponse.json({ error: `Error al crear el establecimiento: ${error.message}` }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Establecimiento y usuario creados exitosamente" });
}
