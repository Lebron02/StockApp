# 📈 Stock Market Simulation API

> **A highly available, stateless REST API simulating a simplified stock market.**
> Built on a *Shared-Nothing* architecture with a strong focus on concurrent transaction safety (Pessimistic Locking). Powered by **Node.js, PostgreSQL, and Nginx**, fully orchestrated with **Docker Compose**.

![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Nginx](https://img.shields.io/badge/NGINX-009639?style=for-the-badge&logo=nginx&logoColor=white)

## Architecture

```
                    ┌─────────────┐
                    │   Client    │
                    └──────┬──────┘
                           │
                    localhost:HOST_PORT
                           │
                    ┌──────▼──────┐
                    │    Nginx    │
                    │ Load Balancer│
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
        ┌─────▼─────┐ ┌───▼───┐ ┌─────▼─────┐
        │  API #1   │ │ API #2│ │  API #3   │
        │ (Node.js) │ │(Node) │ │ (Node.js) │
        └─────┬─────┘ └───┬───┘ └─────┬─────┘
              │            │            │
              └────────────┼────────────┘
                           │
                    ┌──────▼──────┐
                    │ PostgreSQL  │
                    │  Database   │
                    └─────────────┘
```

## Quick Start

**Prerequisites:** Docker and Docker Compose must be installed.

### Start the cluster

```bash
HOST_PORT=8080 docker compose up --build -d
```

The API will be available at `http://localhost:8080`.

### Stop the cluster

```bash
docker compose down
```

### Stop and remove all data

```bash
docker compose down -v
```

## API Reference

### Bank Operations

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/stocks` | Get current bank stock inventory |
| `POST` | `/stocks` | Set/overwrite bank stock inventory |

### Wallet Operations

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/wallets/{wallet_id}` | Get wallet state |
| `GET` | `/wallets/{wallet_id}/stocks/{stock_name}` | Get quantity of a specific stock |
| `POST` | `/wallets/{wallet_id}/stocks/{stock_name}` | Buy or sell a single stock |

### System Operations

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/log` | Get audit log of all successful operations |
| `POST` | `/chaos` | Kill one API instance (chaos testing) |

## API Examples

### Set bank stocks
```bash
curl -X POST http://localhost:8080/stocks \
  -H "Content-Type: application/json" \
  -d '{"stocks": [{"name": "AAPL", "quantity": 100}, {"name": "GOOG", "quantity": 50}]}'
```

### Get bank stocks
```bash
curl http://localhost:8080/stocks
```

### Buy a stock
```bash
curl -X POST http://localhost:8080/wallets/wallet1/stocks/AAPL \
  -H "Content-Type: application/json" \
  -d '{"type": "buy"}'
```

### Sell a stock
```bash
curl -X POST http://localhost:8080/wallets/wallet1/stocks/AAPL \
  -H "Content-Type: application/json" \
  -d '{"type": "sell"}'
```

### Get wallet state
```bash
curl http://localhost:8080/wallets/wallet1
```

### Get specific stock quantity in wallet
```bash
curl http://localhost:8080/wallets/wallet1/stocks/AAPL
```

### Get audit log
```bash
curl http://localhost:8080/log
```

### Chaos: Kill an instance
```bash
curl -X POST http://localhost:8080/chaos
```

## Key Design Decisions

- **Pessimistic Locking**: `SELECT ... FOR UPDATE` on bank and wallet rows prevents double-spending under concurrent requests
- **Stateless API**: All state lives in PostgreSQL; API instances can be killed and restarted freely
- **High Availability**: 3 API replicas behind Nginx; killing one instance via `/chaos` doesn't disrupt service
- **Auto-Recovery**: Docker `restart: unless-stopped` policy brings crashed replicas back automatically
- **Advisory Lock Migrations**: Only one replica runs database migrations on startup; others skip safely

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `HOST_PORT` | `8080` | Host port mapped to Nginx |
| `PORT` | `3000` | Internal API port (set in docker-compose) |
| `DB_HOST` | `db` | PostgreSQL hostname |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_USER` | `postgres` | PostgreSQL username |
| `DB_PASSWORD` | `postgres` | PostgreSQL password |
| `DB_NAME` | `stockmarket` | PostgreSQL database name |
