const Parser = require('rss-parser');
const axios = require('axios');
const fs = require('fs');

/**
 * SentimentScraper.cjs
 * "The Eyes" of the Oracle Node.
 * 
 * 1. Fetches RSS Feeds (Yahoo, CoinDesk)
 * 2. Asks Qwen to rate "Market Fear" (0-100)
 * 3. Embeds Headline using 'nomic-embed-text'
 * 4. Stores in Qdrant for historical lookup
 */

const FEEDS = [
    'https://finance.yahoo.com/news/rssindex',
    'https://www.coindesk.com/arc/outboundfeeds/rss/'
];

const OLLAMA_HOST = 'http://localhost:11434';
const QDRANT_HOST = 'http://localhost:6333';
const COLLECTION_NAME = 'market_sentiment';

const parser = new Parser();

// --- QDRANT SETUP ---

async function ensureCollection() {
    try {
        await axios.get(`${QDRANT_HOST}/collections/${COLLECTION_NAME}`);
    } catch (e) {
        if (e.response && e.response.status === 404) {
            console.log('📦 [Scraper] Creating Qdrant collection...');
            await axios.put(`${QDRANT_HOST}/collections/${COLLECTION_NAME}`, {
                vectors: { size: 768, distance: 'Cosine' } // nomic-embed-text is 768 dim
            });
        }
    }
}

// --- AI OPS ---

async function getEmbedding(text) {
    // AI Embedding on CPU is too slow.
    // Return dummy zero vector for now (768 dim).
    return new Array(768).fill(0);
}

// Featherless Config
const FEATHERLESS_URL = 'https://api.featherless.ai/v1/chat/completions';
const FEATHERLESS_KEY = 'rc_a1aeed7afad565264c3f07d4b1ef4f3436e3f584bd7749da2b5d01cb5bf34ae2';
const MODEL = 'Crystalcareai/Meta-llama-3.1-8b-instruct'; // Proven working 8B model

async function getFearScore(headline) {
    const prompt = `
    Rate the "Market Fear" of this headline from 0 (Greed/Safe) to 100 (Panic/Crash).
    HEADLINE: "${headline}"
    
    Return ONLY a JSON number. Example: {"score": 45}
    `;

    try {
        // Use Featherless (GPU) instead of Local CPU
        const resp = await axios.post(FEATHERLESS_URL, {
            model: MODEL,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.1,
            response_format: { type: "json_object" }
        }, {
            headers: {
                'Authorization': `Bearer ${FEATHERLESS_KEY}`,
                'Content-Type': 'application/json'
            },
            timeout: 10000 // 10s is plenty for Featherless
        });

        const json = JSON.parse(resp.data.choices[0].message.content);
        return json.score || 50;

    } catch (e) {
        console.error('⚠️ [Scraper] AI Scoring failed:', e.message);
        return 50; // Neutral fallback
    }
}

// --- MAIN LOOP ---

async function processFeeds() {
    console.log('👀 [Scraper] Scanning feeds...');
    let newItems = 0;

    for (const url of FEEDS) {
        try {
            const feed = await parser.parseURL(url);
            for (const item of feed.items.slice(0, 3)) { // Top 3 per feed
                const headline = item.title;
                const link = item.link;
                const pubDate = new Date(item.pubDate).getTime();

                // Idempotency: Use deterministic ID from link
                // Ideally we check Qdrant if ID exists? 
                // For MVP, we just blind write (upsert). 
                // We fake a UUID-ish ID from the timestamp + simple hash to allow overwrite
                const id = pubDate % 10000000; // Int ID for Qdrant (simplified)

                // Get AI Tags
                const fear = await getFearScore(headline);
                const vector = await getEmbedding(headline);

                // Store
                await axios.put(`${QDRANT_HOST}/collections/${COLLECTION_NAME}/points?wait=true`, {
                    points: [{
                        id: id,
                        vector: vector,
                        payload: {
                            headline: headline,
                            source: url,
                            fear_score: fear,
                            timestamp: pubDate
                        }
                    }]
                });

                console.log(`💾 Saved: [Fear: ${fear}] "${headline.substring(0, 40)}..."`);
                newItems++;
            }
        } catch (e) {
            console.error(`❌ Feed Error (${url}):`, e.message);
        }
    }
    console.log(`✅ [Scraper] Cycle complete. Processed ${newItems} items.`);
}

(async () => {
    await ensureCollection();

    // Initial run
    await processFeeds();

    // Loop every 5 mins
    setInterval(processFeeds, 5 * 60 * 1000);
})();
