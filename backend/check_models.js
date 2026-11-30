require('dotenv').config();
const fs = require('fs');

async function check() {
    const apiKey = process.env.GROQ_API_KEY;
    try {
        const res = await fetch('https://api.groq.com/openai/v1/models', {
            headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        const data = await res.json();
        const models = (data.data || []).map(m => m.id);
        fs.writeFileSync('available_models.txt', JSON.stringify(models, null, 2));
    } catch (e) {
        fs.writeFileSync('available_models.txt', 'Error: ' + e.message);
    }
}
check();

