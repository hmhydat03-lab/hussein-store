
const SUPABASE_URL = "sb_publishable_X4ay8FxO-ZlI8-YYPr-qzA_8Urvqcjw";
const SUPABASE_KEY = "https://dkimvglwmgzmnmsplwbh.supabase.co/rest/v1/";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

console.log("HUSSEIN STORE connected to Supabase!");

