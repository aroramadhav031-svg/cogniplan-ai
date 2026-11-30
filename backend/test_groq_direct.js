require('dotenv').config();

async function testGroq() {
    const apiKey = process.env.GROQ_API_KEY;
    const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
    console.log('Testing Groq connection with model:', model);

    const startTime = Date.now();
    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model,
                messages: [
                    { role: 'system', content: 'You are CogniPlan AI. Output valid JSON.' },
                    { role: 'user', content: 'Output a test JSON object with { "status": "ok", "message": "Groq is working!" }' }
                ],
                response_format: { type: "json_object" },
                temperature: 0.1
            })
        });

        const duration = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log(`HTTP Status: ${response.status} (completed in ${duration}s)`);

        if (!response.ok) {
            const err = await response.text();
            console.error('Error response:', err);
            return;
        }

        const data = await response.json();
        console.log('Groq Response Content:');
        console.log(data.choices[0].message.content);
        console.log('\nSUCCESS! Groq API is fully operational and blazingly fast!');
    } catch (err) {
        console.error('Fetch error:', err.message);
    }
}

testGroq();

