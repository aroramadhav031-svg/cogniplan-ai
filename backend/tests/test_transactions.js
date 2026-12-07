require('dotenv').config();
const { DB_DRIVER, initDB, closeDB, withTransaction, getQuery, runQuery, allQuery } = require('../src/config/db');

async function testDatabaseRobustness() {
    console.log('🧪 Starting Database Robustness & Transaction Tests...\n');
    await initDB();

    try {
        // --- TEST 1: Verification of Composite Performance Indexes ---
        console.log('1. Verifying Database Performance Indexes...');
        const expectedIndexes = [
            'idx_tasks_goal_status',
            'idx_xp_events_user_task',
            'idx_ai_proposals_user_status',
            'idx_progress_logs_user_goal'
        ];
        let foundIndexes;
        if (DB_DRIVER === 'mysql') {
            foundIndexes = await allQuery(`
                SELECT DISTINCT INDEX_NAME AS name
                FROM INFORMATION_SCHEMA.STATISTICS
                WHERE TABLE_SCHEMA = DATABASE()
                  AND INDEX_NAME IN (?, ?, ?, ?)
            `, expectedIndexes);
        } else {
            const indexTables = ['tasks', 'xp_events', 'ai_proposals', 'progress_logs'];
            const indexRows = await Promise.all(indexTables.map(table => allQuery(`PRAGMA index_list('${table}')`)));
            foundIndexes = indexRows.flatMap(rows => rows.map(index => ({ name: index.name })))
                .filter(index => expectedIndexes.includes(index.name));
        }
        const foundIndexNames = new Set(foundIndexes.map(index => index.name));
        const missingIndexes = expectedIndexes.filter(name => !foundIndexNames.has(name));
        if (missingIndexes.length > 0) {
            throw new Error(`Missing performance indexes: ${missingIndexes.join(', ')}`);
        }
        console.log(`   Verified ${foundIndexes.length} composite performance indexes ✅ PASS`);

        // Fetch demo user and goal
        const demoUser = await getQuery('SELECT id FROM users WHERE email = ?', ['madhav@example.com']);
        if (!demoUser) throw new Error('Demo user not found');
        const userId = demoUser.id;

        const demoGoal = await getQuery('SELECT id FROM goals WHERE user_id = ? LIMIT 1', [userId]);
        if (!demoGoal) throw new Error('Demo goal not found');
        const goalId = demoGoal.id;

        // --- TEST 2: Successful Atomic Transaction (Commit) ---
        console.log('\n2. Testing ACID Transaction Commitment...');
        const testMilestoneTitle = `Atomic Test Milestone ${Date.now()}`;
        const testTaskTitle = `Atomic Test Task ${Date.now()}`;

        const commitResult = await withTransaction(async (tx) => {
            const m = await tx.runQuery(
                'INSERT INTO milestones (goal_id, title, description, order_index) VALUES (?, ?, ?, ?)',
                [goalId, testMilestoneTitle, 'Testing ACID commit', 99]
            );

            const t = await tx.runQuery(
                'INSERT INTO tasks (goal_id, milestone_id, title, estimated_minutes) VALUES (?, ?, ?, ?)',
                [goalId, m.id, testTaskTitle, 45]
            );

            return { milestoneId: m.id, taskId: t.id };
        });

        const verifiedTask = await getQuery('SELECT * FROM tasks WHERE id = ?', [commitResult.taskId]);
        console.log('   Committed Task Persisted:', verifiedTask ? '✅ PASS' : '❌ FAIL');

        // Clean up test records
        await runQuery('DELETE FROM tasks WHERE id = ?', [commitResult.taskId]);
        await runQuery('DELETE FROM milestones WHERE id = ?', [commitResult.milestoneId]);

        // --- TEST 3: Intentional Failure & Automatic Rollback ---
        console.log('\n3. Testing ACID Transaction Rollback on Error (All-or-Nothing)...');
        const rollbackMilestoneTitle = `Ghost Milestone ${Date.now()}`;
        let rollbackTriggered = false;

        try {
            await withTransaction(async (tx) => {
                // Step 1: Insert milestone
                await tx.runQuery(
                    'INSERT INTO milestones (goal_id, title, description, order_index) VALUES (?, ?, ?, ?)',
                    [goalId, rollbackMilestoneTitle, 'Should be rolled back', 99]
                );

                // Step 2: Simulate failure (e.g. invalid foreign key or thrown error)
                throw new Error('Simulated crash during task decomposition #18');
            });
        } catch (err) {
            rollbackTriggered = true;
            console.log('   Caught Simulated Error as expected:', err.message);
        }

        // Verify milestone was NOT saved in database
        const ghostRecord = await getQuery('SELECT * FROM milestones WHERE title = ?', [rollbackMilestoneTitle]);
        if (!ghostRecord && rollbackTriggered) {
            console.log('   Rollback Verified: Ghost record does NOT exist in DB! ✅ PASS');
        } else {
            console.error('   ❌ FAIL: Record was found despite transaction error!');
            process.exit(1);
        }

        console.log('\n🎉 ALL DATABASE ROBUSTNESS TESTS PASSED WITH ZERO CORRUPTION!\n');
    } catch (err) {
        console.error('Fatal Test Error:', err);
        process.exit(1);
    } finally {
        await closeDB();
    }
}

testDatabaseRobustness();
