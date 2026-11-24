# Plate Check

**Calories and nutrients for any recipe, made for people who are new to cooking.**

Paste a recipe the way it's written. Plate Check matches each ingredient to its built-in food list, works out the amounts, and shows calories, protein, fat, carbs, sugars, fiber, calcium and potassium for the whole dish and per serving. You can check recipes without an account. A free account lets you save recipes, keep a profile and follow other cooks.

**Live site:** https://pixel-perfect-align-90.lovable.app

Made by Shalabh A of the TECH36A collective. Contact: shalabh@tech36a.com

## What it's built with

- **[Lovable](https://lovable.dev)** builds and hosts the site. This repo stays in sync with the [Lovable project](https://lovable.dev/projects/1938d5dd-765c-482c-b431-683d22aebfad): pushes to `main` show up in Lovable, and changes made in Lovable are committed here.
- **TanStack Start, React and Vite** run the server and the routes.
- **Plain HTML and JavaScript** for the Plate Check pages themselves, in `src/platecheck/`. The recipe reader lives inside `home.html`.
- **Supabase** (through Lovable Cloud) handles accounts, saved recipes, profiles, follows and profile photos. The scripts that talk to it are in `public/pc-*.js`.
- **Food data** is in `public/foods.csv`: about 2,170 foods with values per 100 g. It started from a food nutrition dataset on Kaggle, and many common ingredients were checked against and corrected from the USDA nutrient database (SR28).

## Run it on your computer

You need [Node.js](https://nodejs.org) (a recent version) and either [Bun](https://bun.sh) or npm.

1. **Get the code**

   ```sh
   git clone https://github.com/sagarwal10/plate-check.git
   cd plate-check
   ```

2. **Install the packages**

   ```sh
   bun install
   ```

   (or `npm install`)

3. **Check the settings file.** The repo already has a `.env` file with the site's public Supabase address and publishable key, so the app can connect. `.env.example` lists every setting name. Never put secret keys in `.env`; put them in `.env.local`, which git ignores.

4. **Start it**

   ```sh
   bun run dev
   ```

   Then open the address it prints in your terminal (it starts with `http://localhost`).

### Other commands

| Command | What it does |
|---|---|
| `bun run build` | Builds the site for production |
| `bun run test` | Runs the tests |
| `bun run lint` | Checks the code for common mistakes |

## Pages

| Address | What it is |
|---|---|
| `/` | The recipe checker |
| `/login`, `/reset-password` | Log in, sign up, reset a password |
| `/profile` | Your profile, and other cooks' profiles |
| `/about`, `/contact`, `/privacy`, `/terms` | Info pages |
| anything else | A friendly "page not found" page |

## License

MIT. See [LICENSE](LICENSE). To report a security problem, see [SECURITY.md](SECURITY.md).

## Handling privacy requests (for the site owner)

The privacy policy promises to answer data requests by email within 30 days. The site has no buttons for these yet, so here's how to do them by hand in your Lovable Cloud (Supabase) dashboard. First, find the person's **user ID**: look up their email in the list of users.

**"Send me a copy of my data"**
1. From the users list: their email, sign-up date and last sign-in.
2. From the `profiles` table: the row whose `id` is their user ID.
3. From the `saved_recipes` table: every row whose `user_id` is their user ID.
4. From the `follows` table: every row whose `follower_id` is their user ID.
5. Export those rows as CSV files and email them to the person, from and to the address they signed up with.

**"Delete my account"**

Deleting the user only removes their profile automatically. Remove everything else too, in this order:
1. In storage, open the `avatars` bucket and delete the folder named with their user ID (their photo).
2. In the SQL editor, run this, replacing `USER_ID` with their user ID:

   ```sql
   delete from public.saved_recipes where user_id = 'USER_ID';
   delete from public.follows where follower_id = 'USER_ID' or followee_id = 'USER_ID';
   ```
3. Delete the user from the users list. This also deletes their profile.
4. Reply to confirm it's done.

**"Remove my photo"**: delete their folder in the `avatars` bucket, then clear `avatar_path` on their row in `profiles`.

**Telling people about big policy changes**: export the users list and email everyone at the address they signed up with.
