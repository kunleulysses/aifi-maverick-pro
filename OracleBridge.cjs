const axios = require('axios');

/**
 * ORACLE BRIDGE
 * Connects the Strategy Core (Local) to the "Oracle Node" (Remote VPS).
 * 
 * Capability 1: Deep Reasoning (DeepSeek-R1)
 * Capability 2: Long-Term Memory (Qdrant Vector DB)
 */

// Oracle Node Config
const ORACLE_HOST = '207.246.84.15';
const QDRANT_URL = `http://${ORACLE_HOST}:6333`;

// Featherless Config (The "New Brain")
const FEATHERLESS_URL = 'https://api.featherless.ai/v1/chat/completions';
const FEATHERLESS_KEY = 'rc_a1aeed7afad565264c3f07d4b1ef4f3436e3f584bd7749da2b5d01cb5bf34ae2';
const MODEL = 'Crystalcareai/Meta-llama-3.1-8b-instruct'; // 8B (70B requires upgrade)

class OracleBridge {
    constructor() {
        this.memoryStructure = 'spiral_v1';
    }

    /**
     * Consults the "Senior Risk Manager" (Featherless AI).
     * Now using Serverless GPUs for 70B parameter reasoning.
     */
    async consultOracle(marketContext) {
        console.log('🔮 [Oracle] Requesting Deep Thought from Featherless...');

        const prompt = `
        You are the Senior Risk Manager for a high-frequency crypto trading bot.
        Analyze this market context and provide a YES/NO on the trade.
        
        CONTEXT:
        ${JSON.stringify(marketContext, null, 2)}
        
        Output JSON ONLY: { "approved": boolean, "reasoning": "string" }
        `;

        try {
            const resp = await axios.post(FEATHERLESS_URL, {
                model: MODEL,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.1,
                response_format: { type: "json_object" } // Force JSON
            }, {
                headers: {
                    'Authorization': `Bearer ${FEATHERLESS_KEY}`,
                    'Content-Type': 'application/json'
                },
                timeout: 30000 // 30s timeout
            });

            const content = resp.data.choices[0].message.content;
            const decision = JSON.parse(content);

            console.log(`🧠 [Oracle] Decision: ${decision.approved ? '✅ YES' : '❌ NO'} (${decision.reasoning})`);
            return decision;

        } catch (e) {
            console.error('⚠️ [Oracle] Braindead (API Error):', e.message);
            // Fallback: If brain fails, trust the "Lizard Brain" (Strategy Engine)
            return { approved: true, reasoning: "Oracle Unreachable - Fallback to Local Instinct" };
        }
    }

    /**
     * Store a trade pattern in Spiral Memory (Qdrant)
     */
    async storeMemory(vector, payload) {
        try {
            await axios.put(`${this.oracleHost}:${this.qdrantPort}/collections/spiral_memory/points`, {
                points: [{
                    id: Date.now(),
                    vector: vector,
                    payload: payload
                }]
            });
            console.log('💾 [OracleBridge] Memory crystallized in Vector DB.');
        } catch (e) {
            // fail silent
        }
    }
}

module.exports = new OracleBridge();
