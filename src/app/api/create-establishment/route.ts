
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

    // The parameters must be passed as an array in the correct order defined in the SP.
    const { error } = await supabaseAdmin.rpc('create_establishment_with_owner', [
        email,
        password,
        ownerFirstName,
        ownerLastName,
        owner_identification,
        owner_phone,
        establishmentName,
        direccion,
        slogan,
        descripcion,
        logo_url
    ]);

    if (error) {
        console.error('Error calling stored procedure:', error);
        return NextResponse.json({ error: `Error al crear el establecimiento: ${error.message}` }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Establecimiento y usuario creados exitosamente" });
}
