# Datos personales

Revisado: 2026-12-27 · No es asesoramiento legal

Un dato personal es cualquier dato de una persona identificada o identificable: también el mail, la IP, la ubicación o un identificador de dispositivo.

Los países salen de la línea «Países» del `CLAUDE.md` del proyecto. Cuenta dónde están las personas, no solo dónde está la empresa. Si no están definidos, aplicá las reglas comunes y poné la pregunta en las dudas.

## Reglas comunes

- **DAT-1 · Lo mínimo.** Cada campo tiene un para qué concreto. Si no lo tiene, no se pide.
- **DAT-2 · Avisar antes.** Donde se piden los datos se dice quién los usa, para qué y cómo ejercer los derechos.
- **DAT-3 · Base para usarlos.** Cada uso se apoya en un contrato, una obligación, el consentimiento u otra base de la ley que aplica. Cuál es la decide Christian: si no está en la doc, es una duda.
- **DAT-4 · Consentimiento de verdad.** Separado de los términos, sin casillas ya marcadas, con fecha y versión del texto guardadas, y tan fácil de retirar como de dar.
- **DAT-5 · Datos sensibles.** Salud, religión, política, sindicato, origen étnico, vida sexual, biometría: no se piden ni se deducen sin una decisión registrada.
- **DAT-6 · Menores.** Si pueden usar el producto, frená y preguntá: cambian la edad y el permiso de los padres según el país.
- **DAT-7 · Acceso.** Se puede juntar y exportar todo lo que hay de una persona.
- **DAT-8 · Corregir y borrar.** El borrado llega a copias, archivos, índices y proveedores. Lo que la ley obliga a guardar se separa y se documenta.
- **DAT-9 · Vencimiento.** Cada dato tiene un plazo y algo que lo borra o lo anonimiza solo.
- **DAT-10 · Fuera de donde no va.** Ni en logs, URLs, mensajes de error, analítica, ni en fixtures o seeds: ahí, datos inventados.
- **DAT-11 · Terceros y otros países.** Mandar datos a un proveedor nuevo (mail, analítica, IA, hosting) es una decisión: qué datos, a qué país y con qué contrato.
- **DAT-12 · Acceso interno.** Cada rol ve solo lo que necesita y queda registrado quién miró datos sensibles.
- **DAT-13 · Privado por defecto.** Lo que una persona carga no es público hasta que lo elige.
- **DAT-14 · Cookies y analítica.** Lo que no es esencial no se carga antes de la elección, y rechazar cuesta lo mismo que aceptar.
- **DAT-15 · Filtraciones.** Tiene que poder saberse qué datos, de quiénes y desde cuándo: los plazos de aviso son de pocos días.

## Por país

| | Ley | Responder pedidos | Avisar una filtración | A tener en cuenta |
| --- | --- | --- | --- | --- |
| **Argentina** | Ley 25.326 | Acceso: 10 días corridos. Corregir o borrar: 5 días hábiles | La ley no fija un plazo | Consentimiento expreso e informado, con excepciones. Límites para mandar datos a países sin protección adecuada. Registro de bases ante la AAIP. Hay proyectos de reforma en el Congreso, ninguno aprobado |
| **Unión Europea** | GDPR | 1 mes | 72 horas a la autoridad, salvo que sea improbable el riesgo; a las personas si el riesgo es alto | Protección desde el diseño, evaluación de impacto si el riesgo es alto, y límites a decisiones solo automáticas. La reforma «Digital Omnibus» no está aprobada: sigue el texto actual |
| **Estados Unidos** | No hay una ley general federal: unas 20 leyes estatales vigentes | California: 45 días; dejar de vender o compartir, 15 días hábiles | Según el estado | California se aplica desde ciertos tamaños de empresa. Respetar la señal Global Privacy Control. Menores de 13 años: COPPA, con permiso verificable de los padres. Salud y finanzas tienen leyes propias: es una duda |
| **Brasil** | LGPD | Acceso completo: 15 días | 3 días hábiles, a la ANPD y a las personas, si hay riesgo o daño relevante | Datos de niños: consentimiento específico de un padre o tutor. Registro de incidentes por 5 años |
| **Reino Unido** | UK GDPR y Data (Use and Access) Act 2025 | 1 mes | 72 horas al ICO, salvo que sea improbable el riesgo | Desde junio de 2026, canal de reclamos con acuse en 30 días |

Si hay varios países, diseñá para el plazo más corto y la regla más exigente. Para otro país, buscá la fuente oficial y poné lo que encontraste en las dudas.

## Fuentes

- Argentina: [Ley 25.326, texto actualizado](https://servicios.infoleg.gob.ar/infolegInternet/anexos/60000-64999/64790/texact.htm)
- Unión Europea: [obligaciones, Comisión Europea](https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/obligations_en), [derechos](https://www.edpb.europa.eu/sme/be-compliant/respect-individuals-rights_en) y [filtraciones, EDPB](https://www.edpb.europa.eu/sme/assess-the-risks/data-breaches_en)
- Estados Unidos: [CCPA, fiscal general de California](https://oag.ca.gov/privacy/ccpa), [COPPA, FTC](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions) y [mapa de leyes estatales](https://www.clym.io/blog/us-privacy-law-comparison-map)
- Brasil: [LGPD](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm) y [reglamento de incidentes](https://www.mattosfilho.com.br/unico/regulamento-incidente-seguranca/)
- Reino Unido: [plazos de respuesta](https://ico.org.uk/for-the-public/time-limits-for-responding-to-data-protection-rights-requests/), [filtraciones](https://www.legislation.gov.uk/eur/2016/679/article/33) y [reclamos, ICO](https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2026/06/new-data-protection-complaints-law-now-in-force/)
