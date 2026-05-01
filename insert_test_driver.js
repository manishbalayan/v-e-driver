require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

async function run() {
  try {
    const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    
    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Supabase URL or Key not found in environment.");
    }
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    const phone = "+919999999999";
    
    const newDriver = {
      id: crypto.randomUUID(),
      tenant_id: crypto.randomUUID(),
      name: "Test Driver",
      phone: phone,
      status: "AVAILABLE"
    };
    
    console.log("Attempting to insert driver...");
    const { data, error } = await supabase
      .from('drivers')
      .insert([newDriver])
      .select();
      
    if (error) {
      console.error("Failed to insert driver:", error);
    } else {
      console.log("Success! Inserted test driver:");
      console.log("Phone used:", phone);
    }
  } catch (err) {
    console.error("Error:", err);
  }
}

run();
