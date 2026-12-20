const SUPABASE_URL = "https://dkimvglwmgzmnmsplwbh.supabase.co";

const SUPABASE_KEY = "sb_publishable_X4ay8FxO-ZlI8-YYPr-qzA_8Urvqcjw";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

console.log("HUSSEIN STORE connected to Supabase!");
supabaseClient
  .from("submissions")
  .select("id")
  .limit(1)
  .then(({ data, error }) => {
    if (error) {
      console.error("Database error:", error.message);
    } else {
      console.log("Database connected successfully!", data);
    }
  });
