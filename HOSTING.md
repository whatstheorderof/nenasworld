# Putting Nena's real mind online (free)

The website stays on Vercel. Her mind is a small Node server that has to keep running (it moves her world 20 times a
second), so it lives on Render. Three free pieces:

| Piece | Service | What it does |
|---|---|---|
| Her thinking | Vercel AI Gateway | The model that chooses what she does and writes what she says |
| Her body | Render (free web service) | Runs `mind/` all day |
| Her memory | Neon Postgres (via Vercel) | Keeps her files, because Render's free disk is wiped on every restart |

## 1. Neon (her memory)
1. Vercel dashboard > **Storage** > **Create** > **Neon** (Serverless Postgres) > free plan. Any region near Frankfurt is good.
2. Open the new database > **.env.local** tab (or **Quickstart**) and copy `DATABASE_URL` (starts with `postgresql://`).
   You don't need to connect it to the website project.

## 2. Vercel AI Gateway (her thinking)
1. Vercel dashboard > **AI Gateway** > **API Keys** > create a key. Copy it.
2. In **Models**, filter to the free tier and pick one. Copy its id (looks like `provider/model-name`).

## 3. Render (her body)
1. render.com > sign in with GitHub > **New** > **Blueprint** > choose `whatstheorderof/nenasworld`. It reads `render.yaml`.
2. Fill in the values it asks for:
   - `DATABASE_URL`: from step 1
   - `OPENAI_API_KEY`: the AI Gateway key from step 2
   - `NENA_MODEL`: the model id from step 2
3. **Apply**. When it's live, copy its address, e.g. `https://nena-mind.onrender.com`. Opening it shows `{"ok":true,"who":"Nena",...}`.
4. In the service's **Environment** tab, copy `CREATOR_KEY` (Render made it). It's your key for feedback and her outbox on `/world.html`.

## 4. Point the website at her
1. Vercel > the nenasworld project > **Settings** > **Environment Variables** > add `VITE_MIND_URL` = the Render address. Redeploy.
2. The card should now say her mind is online instead of "stand-in mind".

## 5. Keep her awake
Render's free plan sleeps after 15 minutes without a visit. The GitHub workflow `.github/workflows/keep-awake.yml`
visits every 10 minutes. Turn it on: GitHub repo > **Settings** > **Secrets and variables** > **Actions** > **Variables**
> add `MIND_URL` = the Render address. (GitHub pauses scheduled workflows after 60 days with no commits; any commit wakes it.)

## Good to know
- If the model is out of free credit or rate-limited, she carries on with her own habits (the same rules the website uses)
  and picks the model up again later. Nothing breaks.
- `NENA_THINK_SECONDS` (default 240) is how often the model thinks about her day. Raise it to spend less.
- Her files are copied to Neon every 15 minutes and whenever Render restarts or redeploys her. A crash loses at most 15 minutes.
- Visitors' notes and chat are never instructions to her, and anything she'd do outside the island waits in the outbox for you.
