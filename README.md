# DietQuest

DietQuest é uma aplicação web de planejamento alimentar com gamificação. A pessoa cria dietas, organiza refeições e alimentos por horário e valida cada refeição realizada. Cada validação concede XP, aumenta o nível e mantém uma sequência diária. Há ainda um catálogo de receitas saudáveis integrado à API gratuita TheMealDB.

O projeto é **totalmente independente** dos diretórios `frontend-gym` e `backend-gym`: não compartilha código, banco, containers, variáveis nem dependências com eles.

## Funcionalidades

- cadastro, login com JWT e senha armazenada com hash bcrypt;
- perfil editável com objetivo, avatar, XP, nível e sequência;
- criação, consulta, edição e exclusão de dietas;
- criação, edição e exclusão de refeições com nome, horário, observações e recompensa;
- vários alimentos por refeição, com porção, calorias e macronutrientes;
- dashboard diário com aderência, roteiro de refeições e progresso;
- check-in e desfazer check-in da refeição do dia;
- regra de pontuação: XP integral entre 30 minutos antes e 120 minutos depois do horário; fora da janela, 60% do XP;
- catálogo de receitas da TheMealDB com busca e detalhes;
- catálogo local de contingência quando a API externa estiver indisponível;
- layout responsivo para computador, tablet e celular.

> O DietQuest é uma ferramenta de organização. Ele não prescreve dieta e não substitui nutricionista ou outro profissional de saúde.

## Tecnologias

| Camada | Tecnologia | Responsabilidade |
|---|---|---|
| Frontend | React, TypeScript, Vite, React Router | Interface e navegação SPA |
| Backend | FastAPI, Python 3.12, SQLAlchemy 2 | API REST, regras e autenticação |
| Banco | PostgreSQL 16 | Persistência relacional |
| Testes | Pytest e TestClient | Testes funcionais do backend |
| Proxy web | Nginx | Entrega do frontend e proxy `/api` |
| Orquestração | Docker Compose | Banco, API e frontend |
| API externa | TheMealDB | Pesquisa gratuita de receitas |

## Inicialização automática do banco

O `docker compose up` cria automaticamente o container PostgreSQL, o banco `dietquest`, o usuário do banco e o volume persistente. O serviço temporário `db-bootstrap` sincroniza a senha do usuário com o `.env`, inclusive quando já existe um volume com uma senha antiga. Depois disso, o backend inicia e executa `Base.metadata.create_all()`, criando automaticamente estas tabelas:

- `users`;
- `diets`;
- `meals`;
- `foods`;
- `meal_foods`;
- `meal_checkins`.

Não é necessário executar arquivos SQL manualmente. Na máquina, o PostgreSQL fica disponível em **`localhost:35`**. Dentro da rede Docker, o backend usa `db:5432`, que é a porta interna padrão do PostgreSQL.

No `docker compose ps -a`, `db-bootstrap` deve aparecer como `Exited (0)`. Isso é esperado: ele executa a sincronização uma vez, termina com sucesso e libera a inicialização do backend.

## Como executar (modo recomendado)

Pré-requisito: Docker com o plugin Docker Compose.

```bash
cd dietquest
cp .env.example .env
docker compose up --build
```

Depois que os três serviços estiverem saudáveis, acesse:

- aplicação: http://localhost:3000
- documentação Swagger: http://localhost:3000/api/docs;
- PostgreSQL para DBeaver/pgAdmin: `localhost`, porta `35`, banco `dietquest`;
- verificação do backend dentro da rede: `docker compose exec backend python -c "import urllib.request; print(urllib.request.urlopen('http://localhost:8000/health').read())"`.

Um tutorial passo a passo, incluindo teste do banco e fluxo sugerido da aplicação, está em [`TUTORIAL_EXECUCAO.md`](TUTORIAL_EXECUCAO.md).

No primeiro acesso, clique em **Criar conta**. Não há usuário ou senha padrão.

Para encerrar sem apagar os dados:

```bash
docker compose down
```

Para apagar containers **e o volume do banco** e recomeçar do zero:

```bash
docker compose down -v
```

## Execução local para desenvolvimento

O banco pode continuar no Docker pela porta `35` ou você pode usar outro PostgreSQL e configurar `DATABASE_URL`.

Backend:

```bash
cd dietquest/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
export DATABASE_URL='postgresql://dietquest:dietquest@localhost:35/dietquest'
export SECRET_KEY='uma-chave-local'
uvicorn app.main:app --reload
```

Frontend, em outro terminal:

```bash
cd dietquest/frontend
npm install
npm run dev
```
Verificar banco de dados:
```
docker exec -it dietquest-db-1 psql -U dietquest -d dietquest
```

O Vite abre em http://localhost:5173 e encaminha `/api` para `localhost:8000`. Nesse modo o Swagger fica em http://localhost:8000/api/docs.

## Testes do backend

Os testes usam SQLite em memória, são isolados do PostgreSQL da aplicação e recriam as tabelas antes de cada caso.

Com Python local:

```bash
cd dietquest/backend
pip install -r requirements-dev.txt
pytest
```

Cobertura opcional:

```bash
pytest --cov=app --cov-report=term-missing
```

Os cenários cobrem cadastro, duplicidade de e-mail, login válido/inválido, proteção JWT, perfil, CRUD de dietas, relação refeição-alimento, CRUD de refeições, dashboard, check-in, XP, sequência, reversão do check-in e proxy de receitas.

## Modelo de dados e relacionamentos

```text
users 1 ─────── N diets 1 ─────── N meals
  │                                      │
  │                                      │ N
  │                                      ├──── meal_foods ──── N foods
  │                                      │       (associação)       │
  │ 1                                    │ 1                       │
  └──────── N meal_checkins N ───────────┘                         │
                         meals N ───────────────────────────── N foods
```

- **N para 1 obrigatório:** muitas dietas pertencem a um usuário (`diets.user_id`); muitas refeições também pertencem a uma dieta (`meals.diet_id`).
- **N para M obrigatório:** uma refeição possui vários alimentos e um alimento pode aparecer em várias refeições. `meal_foods` materializa a relação e armazena quantidade e unidade.
- `meal_checkins` possui restrição única para `(user_id, meal_id, completed_on)`, impedindo XP duplicado no mesmo dia.
- exclusões em cascata evitam refeições e check-ins órfãos.

As tabelas são criadas pelo SQLAlchemy na inicialização da API. Em um produto em produção, a evolução do esquema deve ser feita por migrações (por exemplo, Alembic).

## Telas do frontend

1. **Login e cadastro:** autenticação e escolha do objetivo.
2. **Jornada:** dashboard, XP, nível, sequência, aderência e check-ins.
3. **Minhas dietas:** criação de dietas e composição de refeições/alimentos.
4. **Explorar fit:** pesquisa de receitas na TheMealDB.
5. **Perfil:** edição e resumo do progresso.

## Estrutura de pastas

```text
dietquest/
├── backend/
│   ├── app/
│   │   ├── api/routes/      
│   │   ├── core/
│   │   ├── services/
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   └── main.py
│   ├── tests/
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── services/
│   ├── nginx.conf
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```
