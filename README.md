# codev

Suite de Claude Code para programar con un co-desarrollador: plan antes de codear, opciones, un aviso por paso e informe al cerrar. Es un plugin con un estilo de salida, skills, un subagente revisor y guardas que protegen `main`.

**Estado:** en construcción, hacia la v0.1. El diseño está en [docs/diseno.md](docs/diseno.md).

## Qué trae

| Pieza | Cómo se usa | Qué hace |
| --- | --- | --- |
| Estilo `codev` | Se activa solo | Plan, opciones, un aviso por paso, informe y próximos pasos |
| `/codev:implementar <n>` | Vos | Lleva un issue de punta a punta hasta el PR |
| `/codev:proponer <idea>` | Vos o Claude | Piensa una idea con 2 o 3 enfoques y redacta el issue |
| `codev:revisor` | Claude, antes del PR | Revisión independiente del diff |
| `/codev:nuevo-proyecto` | Vos | Prepara un repo nuevo con el mismo flujo |
| Guardas | Siempre | Frenan el push a `main`, el force push y el merge |

## Instalar (desde la v0.1)

```bash
claude plugin marketplace add BFChristian/codev
claude plugin install codev@bfchristian
```
