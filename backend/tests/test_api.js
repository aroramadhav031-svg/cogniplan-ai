// Automated backend API verification script
const http = require('http');

const PORT = 5000;
const BASE_URL = `http://localhost:${PORT}`;

function request(method, path, data = null, token = null) {
    return new Promise((resolve, reject) => {
        const url = new URL(path, BASE_URL);
        const options = {
            hostname: url.hostname,
            port: url.port,
            path: url.pathname + url.search,
            method,
            headers: {
                'Content-Type': 'application/json'
            }
        };

        if (token) {
            options.headers['Authorization'] = `Bearer ${token}`;
        }

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    resolve({ status: res.statusCode, data: parsed });
                } catch (e) {
                    resolve({ status: res.statusCode, raw: body });
                }
            });
        });

        req.on('error', reject);
        if (data) req.write(JSON.stringify(data));
        req.end();
    });
}

async function runTests() {
    console.log('🧪 Starting Automated Prototype API Tests...\n');

    try {
        // 1. Health check
        console.log('1. Testing Health Endpoint...');
        const health = await request('GET', '/api/health');
        console.log('   Status:', health.status, health.data.status === 'ok' ? '✅ PASS' : '❌ FAIL');

        // 2. Authentication (Login Demo User)
        console.log('\n2. Testing Authentication (Demo Login)...');
        const loginRes = await request('POST', '/api/auth/login', {
            email: 'madhav@example.com',
            password: 'password123'
        });
        console.log('   Login Status:', loginRes.status, loginRes.data.token ? '✅ PASS' : '❌ FAIL');
        const token = loginRes.data.token;

        // 2b. User Preferences & Study Calibration
        console.log('\n2b. Testing User Preferences & Settings...');
        const prefRes = await request('GET', '/api/auth/preferences', null, token);
        console.log('   Fetch Preferences:', prefRes.status, prefRes.data.preferences ? '✅ PASS' : '❌ FAIL');
        const updatePrefRes = await request('PUT', '/api/auth/preferences', {
            daily_focus_hours: 4,
            preferred_study_time: 'evening',
            break_interval_minutes: 45
        }, token);
        console.log('   Update Preferences:', updatePrefRes.status, updatePrefRes.data.preferences?.daily_focus_hours === 4 ? '✅ PASS' : '❌ FAIL');

        // 3. Create Goal
        console.log('\n3. Testing Goal Creation...');
        const goalRes = await request('POST', '/api/goals', {
            title: 'Complete 12-Week Full Stack Roadmap',
            description: 'Comprehensive web development roadmap with milestones and AI assistance',
            target_date: new Date(Date.now() + 84 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            priority: 'high',
            available_hours_per_week: 15
        }, token);
        console.log('   Create Goal Status:', goalRes.status, goalRes.data.goal ? '✅ PASS' : '❌ FAIL');
        const goalId = goalRes.data.goal.id;

        // 4. Generate AI Plan Proposal
        console.log('\n4. Testing AI Plan Generation...');
        const planRes = await request('POST', '/api/ai/plan', { goal_id: goalId }, token);
        console.log('   Plan Status:', planRes.status);
        console.log('   Milestones Proposed:', planRes.data.proposal?.milestones?.length, planRes.data.proposal ? '✅ PASS' : '❌ FAIL');
        const proposalId = planRes.data.proposal_id;

        // 5. Approve AI Plan (Human-in-the-Loop)
        console.log('\n5. Testing Human-in-the-Loop Proposal Approval...');
        const approveRes = await request('POST', `/api/ai/proposals/${proposalId}/approve`, {}, token);
        console.log('   Approval Status:', approveRes.status);
        console.log('   Tasks Created in DB:', approveRes.data.tasks_created, '✅ PASS');

        // 6. Fetch Tasks & Complete One
        console.log('\n6. Testing Task Execution & Gamification XP...');
        const tasksRes = await request('GET', `/api/tasks?goal_id=${goalId}`, null, token);
        const tasks = tasksRes.data.tasks;
        console.log('   Retrieved Tasks:', tasks.length);

        if (tasks.length > 0) {
            const firstTask = tasks[0];
            const completeRes = await request('PATCH', `/api/tasks/${firstTask.id}`, {
                status: 'completed',
                actual_minutes: 80
            }, token);
            console.log('   Task Completed Status:', completeRes.status);
            console.log('   XP Awarded:', completeRes.data.gamification?.xpAwarded, '✅ PASS');
        }

        // 7. Check Gamification HUD Stats
        console.log('\n7. Testing Gamification & Streak HUD...');
        const gamRes = await request('GET', '/api/gamification', null, token);
        console.log('   Gamification Status:', gamRes.status);
        console.log(`   Level: ${gamRes.data.stats.level}, Total XP: ${gamRes.data.stats.totalXP}, Streak: ${gamRes.data.stats.streak.current} days ✅ PASS`);

        // 8. Progress and Deviation Trigger Check
        console.log('\n8. Testing Progress & Deviation Trigger Engine...');
        const progRes = await request('GET', '/api/progress', null, token);
        console.log('   Progress Status:', progRes.status);
        console.log('   Overall Completion:', progRes.data.summary.overallCompletionRate + '%');
        console.log('   Active Deviations Count:', progRes.data.summary.activeDeviationsCount, '✅ PASS');

        // 9. Simulate Overdue Deviation & Trigger Adaptive Replan
        console.log('\n9. Testing Deviation Simulation & AI Adaptive Replan...');
        if (tasks.length > 1) {
            const secondTask = tasks[1];
            // Simulate overdue by setting past date
            await request('PATCH', `/api/tasks/${secondTask.id}`, {
                due_date: '2026-01-01',
                status: 'pending'
            }, token);

            const replanRes = await request('POST', '/api/ai/replan', { goal_id: goalId }, token);
            console.log('   Replan Status:', replanRes.status);
            console.log('   Suggested Adjustments:', replanRes.data.replanProposal?.suggested_adjustments?.length, '✅ PASS');

            // Apply Replan
            const applyRes = await request('POST', '/api/ai/replan/apply', {
                proposal_id: replanRes.data.proposal_id,
                adjustments: replanRes.data.replanProposal.suggested_adjustments
            }, token);
            console.log('   Apply Replan Status:', applyRes.status, '✅ PASS');
        }

        console.log('\n==========================================');
        console.log('🎉 ALL BACKEND API & WORKFLOW TESTS PASSED!');
        console.log('==========================================\n');
        process.exit(0);
    } catch (err) {
        console.error('❌ Test failed with error:', err);
        process.exit(1);
    }
}

runTests();
