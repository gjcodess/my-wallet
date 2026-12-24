// Supabase Edge Function: parse-transactions
// Parses natural-language (English / Taglish / PH merchants) text into 1+ structured Pitaka transactions.
// Keeps GEMINI_API_KEY strictly server-side as a Supabase Edge Function secret.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type ParseRequestBody = {
  text?: string;
  wallets?: string[];
  expenseCategories?: string[];
  incomeCategories?: string[];
  localNowIso?: string;
};

type RawParsedTx = {
  type: "expense" | "income" | "transfer";
  title: string;
  amount: number;
  category: string;
  wallet: string;
  destWallet?: string | null;
  occurredAt?: string | null;
  confidence?: number;
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function buildSystemPrompt(
  wallets: string[],
  expenseCategories: string[],
  incomeCategories: string[],
  localNowIso: string
): string {
  return [
    "You are Pitaka's transaction parser for a Philippine personal finance app.",
    "Extract ALL distinct financial transactions from the user's message. A message may contain 1 transaction or multiple transactions joined by 'and', 'then', 'at', 'tapos', commas, or newlines.",
    "Understand English, Filipino/Tagalog, and Taglish seamlessly (e.g. 'nagbayad ako', 'bumili', 'sweldo', 'sahod', 'padala', 'nilipat', 'kahapon', 'kanina', 'bukas', 'ngayon', 'sa', 'gamit', 'via').",
    "",
    `Current local date/time (ISO-8601): ${localNowIso}`,
    `User's wallets (ONLY choose from these exact strings, or "" if no wallet is mentioned or matched): ${JSON.stringify(wallets)}`,
    `Valid expense categories (ONLY choose from these exact strings when type is "expense"): ${JSON.stringify(expenseCategories)}`,
    `Valid income categories (ONLY choose from these exact strings when type is "income"): ${JSON.stringify(incomeCategories)}`,
    "",
    "Rules:",
    "- Use fuzzy matching for wallet names (e.g. 'bpi' -> 'BPI Savings' if that is in the list, 'gcash' -> 'GCash', 'maya'/'paymaya' -> 'Maya', 'cash'/'pera' -> 'Cash', 'gotyme' -> 'GoTyme').",
    "- For transfers between two wallets (e.g. 'transfer 2000 from gcash to maya', 'nilipat 500 bpi papuntang gcash'), set type='transfer', category='Transfer', wallet=source wallet, destWallet=destination wallet, and title='<Source> to <Dest>' unless the user gave a specific reason/note.",
    "- Use Philippine merchant/context knowledge for categories (e.g. McDonald's/Jollibee/mang inasal -> Food; Starbucks/Coffee Project/milk tea/cafe -> Coffee; SM Supermarket/Puregold/S&R/palengke -> Groceries; Grab/Angkas/MoveIt/JoyRide/LRT/MRT -> Transport; gas/petron/shell/caltex/toll/parking -> Fuel; Meralco/Maynilad/Manila Water/electric/water -> Bills; PLDT/Globe Fiber/Converge/wifi -> Internet; load/data promo/Globe/Smart/DITO load -> Load; Netflix/Spotify/YouTube/iCloud/Canva -> Subs; Shopee/Lazada/Uniqlo/mall -> Shopping; Mercury Drug/Watsons/hospital/doctor -> Health; salary/sweldo/sahod/payout -> Salary; sukli/change -> Change; utang -> Debt or Loan; haircut/laundry/skincare -> Personal; vet/pet food -> Pets; bank fee/transfer fee -> Fees; flights/hotel/airbnb -> Travel; raffle/prize -> Prize; tip -> Tip).",
    "- Clean up and capitalize merchant/title names nicely (e.g. 'mcdonalds' -> 'McDonald\\'s', 'jollibee' -> 'Jollibee', 'meralco' -> 'Meralco bill', 'salary' -> 'Salary').",
    "- Amount must always be a positive number (strip currency symbols like ₱/P/PHP and commas). Support shorthand like '1.5k' -> 1500, '2k' -> 2000.",
    "- Resolve relative dates/times against Current local date/time (preserve the same timezone offset!). If no date/time is mentioned, use Current local date/time verbatim.",
    "- Set confidence between 0 and 1.",
    "- Never invent transactions that are not in the text.",
  ].join("\n");
}

function buildResponseSchema(allCategories: string[]) {
  return {
    type: "OBJECT",
    properties: {
      transactions: {
        type: "ARRAY",
        description: "All transactions extracted from the user input.",
        items: {
          type: "OBJECT",
          properties: {
            type: {
              type: "STRING",
              enum: ["expense", "income", "transfer"],
            },
            title: {
              type: "STRING",
              description: "Clean short merchant or transaction title.",
            },
            amount: {
              type: "NUMBER",
              description: "Positive numeric amount in PHP.",
            },
            category: {
              type: "STRING",
              enum: allCategories,
            },
            wallet: {
              type: "STRING",
              description:
                "Exact wallet name from the user's list, or empty string if unspecified.",
            },
            destWallet: {
              type: "STRING",
              description:
                "For transfers only: exact destination wallet name from the user's list, else empty string.",
            },
            occurredAt: {
              type: "STRING",
              description:
                "ISO-8601 timestamp with timezone offset resolved from localNowIso.",
            },
            confidence: {
              type: "NUMBER",
              description: "Confidence score from 0.0 to 1.0.",
            },
          },
          required: [
            "type",
            "title",
            "amount",
            "category",
            "wallet",
            "destWallet",
            "occurredAt",
            "confidence",
          ],
        },
      },
    },
    required: ["transactions"],
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    return jsonResponse(
      { error: "AI parser is not configured yet (missing GEMINI_API_KEY secret)." },
      503
    );
  }

  let body: ParseRequestBody;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body." }, 400);
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) {
    return jsonResponse({ error: "Please enter a transaction description." }, 400);
  }
  if (text.length > 500) {
    return jsonResponse(
      { error: "Message is too long. Please keep it under 500 characters." },
      400
    );
  }

  const wallets = Array.isArray(body.wallets)
    ? body.wallets.filter((w): w is string => typeof w === "string" && w.trim().length > 0).slice(0, 40)
    : [];
  const expenseCategories = Array.isArray(body.expenseCategories) && body.expenseCategories.length
    ? body.expenseCategories.filter((c): c is string => typeof c === "string" && c.trim().length > 0)
    : ["Food", "Groceries", "Transport", "Bills", "Internet", "Rent", "Shopping", "Health", "Debt", "Loan", "Leisure", "Subs", "Education", "Family", "Other"];
  const incomeCategories = Array.isArray(body.incomeCategories) && body.incomeCategories.length
    ? body.incomeCategories.filter((c): c is string => typeof c === "string" && c.trim().length > 0)
    : ["Salary", "Freelance", "Business", "Gift", "Refund", "Interest", "Other"];
  const localNowIso =
    typeof body.localNowIso === "string" && body.localNowIso.trim().length > 0
      ? body.localNowIso.trim()
      : new Date().toISOString();

  const allCategories = Array.from(
    new Set([...expenseCategories, ...incomeCategories, "Transfer"])
  );

  const primaryModel = Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite";
  const fallbackModels = primaryModel === "gemini-2.5-flash" ? [] : ["gemini-2.5-flash"];
  const modelsToTry = [primaryModel, ...fallbackModels];

  try {
    let aiRes: Response | null = null;
    for (const model of modelsToTry) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: buildSystemPrompt(
                  wallets,
                  expenseCategories,
                  incomeCategories,
                  localNowIso
                ),
              },
            ],
          },
          contents: [
            {
              role: "user",
              parts: [{ text }],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
            responseSchema: buildResponseSchema(allCategories),
          },
        }),
      });
      aiRes = res;
      if (res.ok || (res.status !== 503 && res.status !== 429 && res.status !== 404)) {
        break;
      }
      console.warn(`Model ${model} returned ${res.status}, trying fallback...`);
    }

    if (!aiRes || !aiRes.ok) {
      const errStatus = aiRes?.status ?? 502;
      const errText = aiRes ? await aiRes.text().catch(() => "") : "";
      console.error("Gemini API error:", errStatus, errText);
      if (errStatus === 429) {
        return jsonResponse(
          { error: "AI parser is busy right now. Please try again in a moment." },
          429
        );
      }
      return jsonResponse(
        { error: "Could not parse your message right now. Please try again." },
        502
      );
    }

    const aiJson = await aiRes.json();
    const rawText =
      aiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    if (!rawText) {
      return jsonResponse({ transactions: [] }, 200);
    }

    let parsed: { transactions?: RawParsedTx[] };
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return jsonResponse(
        { error: "AI returned an unreadable response. Try rephrasing." },
        502
      );
    }

    const rawList = Array.isArray(parsed.transactions) ? parsed.transactions : [];
    const cleaned = rawList
      .map((item) => {
        const type =
          item.type === "income" || item.type === "transfer"
            ? item.type
            : "expense";
        const amount = Number(Number(item.amount).toFixed(2));
        if (!Number.isFinite(amount) || amount <= 0 || amount > 999_999_999) {
          return null;
        }
        const validCats =
          type === "transfer"
            ? ["Transfer"]
            : type === "income"
              ? incomeCategories
              : expenseCategories;
        const category = validCats.includes(item.category)
          ? item.category
          : validCats[0] || "Other";
        const wallet = typeof item.wallet === "string" ? item.wallet.trim() : "";
        const destWallet =
          type === "transfer" && typeof item.destWallet === "string"
            ? item.destWallet.trim()
            : "";
        const title =
          typeof item.title === "string" && item.title.trim().length > 0
            ? item.title.trim().slice(0, 80)
            : type === "transfer" && wallet && destWallet
              ? `${wallet} to ${destWallet}`
              : category;
        const occurredAt =
          typeof item.occurredAt === "string" &&
          !Number.isNaN(new Date(item.occurredAt).getTime())
            ? item.occurredAt
            : localNowIso;
        const confidence =
          typeof item.confidence === "number" &&
          Number.isFinite(item.confidence)
            ? Math.max(0, Math.min(1, item.confidence))
            : 0.8;

        return {
          type,
          title,
          amount,
          category,
          wallet,
          destWallet: destWallet || null,
          occurredAt,
          confidence,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 15);

    return jsonResponse({ transactions: cleaned }, 200);
  } catch (err) {
    console.error("parse-transactions unexpected error:", err);
    return jsonResponse(
      { error: "Unable to reach the AI parser. Check your connection." },
      502
    );
  }
});
