# Configuración de cobros Premium — Entertainment Hub

## Estado

La integración de backend está preparada para crear suscripciones mensuales de S/ 9.90 con Mercado Pago y activar la membresía únicamente después de verificar una notificación firmada del proveedor. No procesa cobros hasta que se configuren credenciales reales.

## 1. Crear tu cuenta de Mercado Pago

1. Crea una cuenta personal en https://www.mercadopago.com.pe/.
2. Completa la validación de identidad y los datos solicitados por Mercado Pago.
3. Ingresa al portal de desarrolladores desde tu cuenta y crea una aplicación para Entertainment Hub.
4. Revisa que tu cuenta tenga habilitado el producto de suscripciones/pagos recurrentes en Perú. La disponibilidad y los requisitos los determina Mercado Pago.
5. Conserva las credenciales privadas en un gestor seguro. No las envíes por chat ni las publiques en GitHub.

## 2. Configurar variables privadas en Vercel

En Project Settings → Environment Variables, añade para Production:

- `MERCADOPAGO_ACCESS_TOKEN`: Access Token de producción de la aplicación.
- `MERCADOPAGO_WEBHOOK_SECRET`: clave secreta de firma de notificaciones/webhooks.
- `SUPABASE_URL`: URL del proyecto Supabase.
- `SUPABASE_SERVICE_ROLE_KEY`: clave service_role del proyecto Supabase.
- `APP_URL`: URL pública estable de Entertainment Hub.

Estas variables son exclusivamente server-side. No uses el prefijo `VITE_` para secretos. Nunca añadas Access Token, service role key o webhook secret al repositorio, al navegador o a mensajes.

## 3. Registrar el webhook en Mercado Pago

Configura la URL pública:

`https://TU-DOMINIO/api/mercadopago/webhook`

Selecciona las notificaciones de suscripciones/preapproval que ofrece el panel para tu aplicación y copia la clave de firma en `MERCADOPAGO_WEBHOOK_SECRET`. La función valida la firma y consulta la suscripción directamente a Mercado Pago antes de actualizar el estado en Supabase.

## 4. Ejecutar el esquema SQL

En Supabase → SQL Editor, ejecuta el contenido actualizado de `supabase/schema.sql`. Esto crea la tabla `subscriptions` y permite que cada usuario autenticado lea únicamente su propia membresía. Las escrituras quedan reservadas al backend.

## 5. Pruebas antes de cobrar en producción

1. Configura primero credenciales de prueba si Mercado Pago las proporciona para tu cuenta/producto.
2. Verifica la creación de una suscripción, retorno al sitio y notificación firmada.
3. Comprueba que el estado solo cambie a `authorized` tras consultar la suscripción real en Mercado Pago.
4. Prueba cancelación, pausa, pagos rechazados y renovación.
5. Cambia a credenciales de producción solo después de completar las pruebas.

## Modelo comercial inicial

- Plan: Entertainment Hub Plus.
- Precio: S/ 9.90.
- Periodicidad: mensual.
- Moneda: PEN.
- El catálogo general seguirá siendo gratuito.

## Endpoints implementados

- `POST /api/mercadopago/subscribe`: requiere sesión válida de Supabase y crea la suscripción.
- `POST /api/mercadopago/webhook`: valida la firma, consulta el estado con Mercado Pago y sincroniza la membresía.

La integración no debe anunciarse como cobro activo hasta completar las credenciales, el SQL, la configuración del webhook y las pruebas de extremo a extremo.
