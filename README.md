# Fuel Prices API

Backend pequeño para importar precios de combustible desde S3 a PostgreSQL y consultar promedios normalizados por periodos.

## Stack

- Node.js + TypeScript
- Express
- PostgreSQL con `pg`
- AWS SDK v3 para S3
- `csv-parse` para CSV
- Docker Compose para la base

## Correr local

```bash
npm install
cp .env.example .env
docker compose up -d
npm run migrate
npm run ingest sample
npm run dev
```

La API queda en `http://localhost:3000`.

Para importar desde S3, deja el archivo `key.csv` en la raíz y corre:

```bash
npm run ingest
```

También se puede disparar desde HTTP:

```bash
curl -X POST http://localhost:3000/admin/ingest \
  -H 'content-type: application/json' \
  -d '{"source":"sample"}'
```

Sin `source`, el endpoint usa S3.

## API

### Health

```http
GET /health
```

### Prices

```http
GET /prices
```

Parámetros:

- `scope`: `national`, `state` o `metro`
- `state`: abreviación, por ejemplo `CA`
- `metro`: nombre del metro como viene en el CSV
- `grades`: lista separada por coma. Valores: `regular`, `mid_grade`, `premium`, `diesel`
- `bucket`: `weekly`, `monthly` o `range`
- `start`: fecha inicial para `weekly` y `monthly`
- `count`: número de buckets para `weekly` y `monthly`
- `from`, `to`: fechas para `range`

Ejemplos:

```bash
curl "http://localhost:3000/prices?scope=national&grades=regular,diesel&bucket=weekly&start=2025-12-28&count=2"
```

```bash
curl "http://localhost:3000/prices?scope=state&state=CA&grades=regular,premium&bucket=monthly&start=2025-12-15&count=1"
```

```bash
curl "http://localhost:3000/prices?scope=metro&state=CA&metro=Los%20Angeles-Long%20Beach&grades=regular&bucket=range&from=2025-12-01&to=2026-01-01"
```

Respuesta:

```json
{
  "scope": { "type": "national" },
  "buckets": [
    {
      "start": "2025-12-28T00:00:00.000Z",
      "end": "2026-01-04T00:00:00.000Z",
      "points": 475,
      "prices": {
        "regular": 3.121,
        "diesel": 3.812
      }
    }
  ]
}
```

## Modelo

`metros` guarda la dimensión geográfica. `fuel_prices` guarda una lectura por metro y fecha, con las cuatro columnas de combustible del CSV. Hay una restricción única por `metro_id + reading_date` para que la importación sea idempotente.

Índices principales:

- `fuel_prices(reading_date)` para filtrar por periodo
- `fuel_prices(metro_id, reading_date)` para consultas por metro
- `metros(state_abbr)` para agregación por estado

## Normalización

Cada bucket usa límites semiabiertos: `start <= reading_date < end`. Dentro de cada bucket se promedian los puntos disponibles para el scope pedido. Para `state` y `national`, primero el filtro espacial incluye todos los metros de ese scope y después se promedian las lecturas del periodo.

Esta decisión funciona bien si los archivos llegan diariamente o con una frecuencia estable. Con más tiempo, agregaría una opción de promedio ponderado por tiempo para cubrir datasets con huecos grandes entre lecturas.

## Stack equivalente en .NET

- ASP.NET Core Minimal APIs en lugar de Express
- Npgsql en lugar de `pg`
- EF Core o DbUp para migraciones
- AWSSDK.S3 para S3
- CsvHelper para CSV

Usaría Minimal APIs porque el servicio es pequeño y el contrato HTTP es simple. Para una versión más grande con más lógica de dominio, EF Core ayudaría con cambios de modelo, aunque para consultas agregadas seguiría usando SQL explícito.
