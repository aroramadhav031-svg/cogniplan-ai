// AI Adapter: isolates model communication, provides structured proposal generation and replanning with deterministic validation.

/**
 * Validates the structured output schema of an AI proposal.
 * Schema:
 * {
 *   goal_summary: string,
 *   recommended_total_hours: number,
 *   milestones: [
 *     {
 *       title: string,
 *       description: string,
 *       order_index: number,
 *       target_date: string,
 *       tasks: [
 *         {
 *           title: string,
 *           description: string,
 *           estimated_minutes: number,
 *           priority: 'low' | 'medium' | 'high',
 *           due_date: string
 *         }
 *       ]
 *     }
 *   ]
 * }
 */
function validateProposalSchema(proposal) {
    if (!proposal || typeof proposal !== 'object') {
        throw new Error('Proposal must be a valid JSON object');
    }
    if (!Array.isArray(proposal.milestones) || proposal.milestones.length === 0) {
        throw new Error('Proposal must contain at least one milestone');
    }

    for (const milestone of proposal.milestones) {
        if (!milestone.title || typeof milestone.title !== 'string') {
            throw new Error('Each milestone must have a valid title');
        }
        if (!Array.isArray(milestone.tasks) || milestone.tasks.length === 0) {
            throw new Error(`Milestone "${milestone.title}" must contain at least one task`);
        }
        for (const task of milestone.tasks) {
            if (!task.title || typeof task.title !== 'string') {
                throw new Error('Each task must have a title');
            }
            if (!task.estimated_minutes || typeof task.estimated_minutes !== 'number') {
                task.estimated_minutes = 60; // Default fallback
            }
            if (!['low', 'medium', 'high'].includes(task.priority)) {
                task.priority = 'medium';
            }
        }
    }
    return true;
}

/**
 * Intelligent deterministic AI planning engine.
 * Generates structured domain-aware milestone and task decomposition based on user constraints.
 */
function generateDeterministicPlan(goal, preferences = {}) {
    const title = (goal.title || '').toLowerCase();
    const hoursPerWeek = goal.available_hours_per_week || 10;
    const targetDate = goal.target_date ? new Date(goal.target_date) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    const now = new Date();
    const totalDays = Math.max(14, Math.ceil((targetDate - now) / (1000 * 60 * 60 * 24)));

    // Helper to calculate date offsets
    const getDateOffset = (dayOffset) => {
        const d = new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
        return d.toISOString().split('T')[0];
    };

    let milestones = [];

    if (title.includes('web') || title.includes('develop') || title.includes('full stack') || title.includes('software') || title.includes('app') || title.includes('frontend') || title.includes('backend')) {
        // Engineering / Web development curriculum
        const stage1Days = Math.floor(totalDays * 0.25);
        const stage2Days = Math.floor(totalDays * 0.50);
        const stage3Days = Math.floor(totalDays * 0.75);
        const stage4Days = totalDays;

        milestones = [
            {
                title: 'Phase 1: Architecture & Foundation Setup',
                description: 'Set up development workspace, Git version control, database schemas, and foundational dependencies.',
                order_index: 1,
                target_date: getDateOffset(stage1Days),
                tasks: [
                    {
                        title: 'Setup repository and project scaffolding',
                        description: 'Initialize Git repo, configure frontend Vite/React and backend Node/Express environments.',
                        estimated_minutes: 90,
                        priority: 'high',
                        due_date: getDateOffset(Math.floor(stage1Days * 0.3))
                    },
                    {
                        title: 'Design relational database schema',
                        description: 'Normalize tables for users, goals, milestones, and tasks with foreign key constraints.',
                        estimated_minutes: 120,
                        priority: 'high',
                        due_date: getDateOffset(Math.floor(stage1Days * 0.6))
                    },
                    {
                        title: 'Implement JWT authentication & user isolation',
                        description: 'Secure passwords with bcrypt and set up token-based route authorization.',
                        estimated_minutes: 150,
                        priority: 'medium',
                        due_date: getDateOffset(stage1Days)
                    }
                ]
            },
            {
                title: 'Phase 2: Core Task & Goal Management Engine',
                description: 'Build robust CRUD APIs, state transitions, and responsive dashboard interfaces.',
                order_index: 2,
                target_date: getDateOffset(stage2Days),
                tasks: [
                    {
                        title: 'Build goal & milestone lifecycle endpoints',
                        description: 'Implement REST endpoints for creating, editing, and archiving goals with milestones.',
                        estimated_minutes: 120,
                        priority: 'high',
                        due_date: getDateOffset(stage1Days + Math.floor((stage2Days - stage1Days) * 0.4))
                    },
                    {
                        title: 'Implement interactive task board (Kanban / list)',
                        description: 'Enable users to view, complete, postpone, and reorder active tasks with immediate UI feedback.',
                        estimated_minutes: 180,
                        priority: 'high',
                        due_date: getDateOffset(stage2Days)
                    }
                ]
            },
            {
                title: 'Phase 3: AI Planning & Adaptive Replanning Module',
                description: 'Connect AI service adapter, structured proposal review workflow, and deviation triggers.',
                order_index: 3,
                target_date: getDateOffset(stage3Days),
                tasks: [
                    {
                        title: 'Create AI Adapter and proposal schema validator',
                        description: 'Ensure model outputs conform to strict JSON schemas before presenting for human review.',
                        estimated_minutes: 120,
                        priority: 'high',
                        due_date: getDateOffset(stage2Days + Math.floor((stage3Days - stage2Days) * 0.5))
                    },
                    {
                        title: 'Build deviation detection and replanning engine',
                        description: 'Detect overdue tasks and workload mismatches, generating actionable reschedule suggestions.',
                        estimated_minutes: 150,
                        priority: 'high',
                        due_date: getDateOffset(stage3Days)
                    }
                ]
            },
            {
                title: 'Phase 4: Gamification, Testing & Demo Verification',
                description: 'Implement XP progression, streak tracking, verification test suite, and documentation.',
                order_index: 4,
                target_date: getDateOffset(stage4Days),
                tasks: [
                    {
                        title: 'Integrate XP awards, streaks and achievement badges',
                        description: 'Award XP on task completion and maintain consecutive daily activity counters.',
                        estimated_minutes: 90,
                        priority: 'medium',
                        due_date: getDateOffset(stage3Days + Math.floor((stage4Days - stage3Days) * 0.5))
                    },
                    {
                        title: 'Execute end-to-end user journey test & documentation',
                        description: 'Verify two isolated accounts, simulated task deviation, and replanning approval flow.',
                        estimated_minutes: 120,
                        priority: 'high',
                        due_date: getDateOffset(stage4Days)
                    }
                ]
            }
        ];
    } else if (title.includes('fitness') || title.includes('body') || title.includes('muscle') || title.includes('lean') || title.includes('gym') || title.includes('workout') || title.includes('weight') || title.includes('diet') || title.includes('fat') || title.includes('cardio') || title.includes('health') || title.includes('exercise')) {
        // Fitness, Hypertrophy & Body Recomposition Domain
        const stage1Days = Math.floor(totalDays * 0.30);
        const stage2Days = Math.floor(totalDays * 0.70);
        const stage3Days = totalDays;

        milestones = [
            {
                title: 'Phase 1: Nutrition Blueprint, Macro Targets & Form Mastery',
                description: 'Establish caloric baseline, macronutrient split (protein/carbs/fats), and master fundamental compound lift techniques.',
                order_index: 1,
                target_date: getDateOffset(stage1Days),
                tasks: [
                    {
                        title: 'Calculate TDEE, caloric targets & daily protein goal (1.8-2.2g/kg)',
                        description: 'Determine exact maintenance calories, set moderate surplus/deficit, and map daily protein intake.',
                        estimated_minutes: 60,
                        priority: 'high',
                        due_date: getDateOffset(Math.floor(stage1Days * 0.3))
                    },
                    {
                        title: 'Baseline physical assessment & compound movement form calibration',
                        description: 'Record body measurements, baseline weight, and practice squat/bench/deadlift form mechanics.',
                        estimated_minutes: 90,
                        priority: 'high',
                        due_date: getDateOffset(Math.floor(stage1Days * 0.6))
                    },
                    {
                        title: 'Structure weekly training split (Push/Pull/Legs or Upper/Lower)',
                        description: 'Lock in 4-5 focused weekly workout windows that match current time constraints.',
                        estimated_minutes: 45,
                        priority: 'medium',
                        due_date: getDateOffset(stage1Days)
                    }
                ]
            },
            {
                title: 'Phase 2: Progressive Overload & Hypertrophy Execution',
                description: 'Drive muscle protein synthesis through progressive weight increments, consistent volume, and recovery hygiene.',
                order_index: 2,
                target_date: getDateOffset(stage2Days),
                tasks: [
                    {
                        title: 'Execute hypertrophy resistance training with progressive overload logging',
                        description: 'Track weights, reps, and RPE for primary working sets across all muscle groups.',
                        estimated_minutes: 120,
                        priority: 'high',
                        due_date: getDateOffset(stage1Days + Math.floor((stage2Days - stage1Days) * 0.4))
                    },
                    {
                        title: 'Weekly meal prep batching & daily hydration tracking (3-4L)',
                        description: 'Prep high-protein meals in advance to eliminate dietary adherence friction.',
                        estimated_minutes: 90,
                        priority: 'medium',
                        due_date: getDateOffset(stage1Days + Math.floor((stage2Days - stage1Days) * 0.7))
                    },
                    {
                        title: 'Mid-cycle strength benchmark & recovery sleep audit (7-8 hrs)',
                        description: 'Assess lift progression, evaluate central nervous system fatigue, and optimize sleep hygiene.',
                        estimated_minutes: 45,
                        priority: 'medium',
                        due_date: getDateOffset(stage2Days)
                    }
                ]
            },
            {
                title: 'Phase 3: Body Recomposition, Conditioning & Routine Consolidation',
                description: 'Refine leanness through zone-2 cardio, maintain dense muscular strength, and cement permanent habits.',
                order_index: 3,
                target_date: getDateOffset(stage3Days),
                tasks: [
                    {
                        title: 'Integrate low-impact Zone-2 cardio sessions (30 mins x 3 weekly)',
                        description: 'Accelerate fat oxidation and cardiovascular health without impairing muscular recovery.',
                        estimated_minutes: 90,
                        priority: 'high',
                        due_date: getDateOffset(stage2Days + Math.floor((stage3Days - stage2Days) * 0.5))
                    },
                    {
                        title: 'Final body composition review, milestone photos & maintenance plan',
                        description: 'Compare baseline measurements against current metrics and set ongoing maintenance calories.',
                        estimated_minutes: 60,
                        priority: 'high',
                        due_date: getDateOffset(stage3Days)
                    }
                ]
            }
        ];
    } else if (title.includes('exam') || title.includes('study') || title.includes('dsa') || title.includes('interview') || title.includes('course') || title.includes('gate') || title.includes('cert') || title.includes('learn')) {
        // Academic & Exam Preparation Domain
        const stage1Days = Math.floor(totalDays * 0.30);
        const stage2Days = Math.floor(totalDays * 0.65);
        const stage3Days = totalDays;

        milestones = [
            {
                title: 'Phase 1: Syllabus Decomposition & Core Concept Mapping',
                description: 'Break down exam syllabus into high-yield topics, gather accredited study materials, and take a diagnostic benchmark test.',
                order_index: 1,
                target_date: getDateOffset(stage1Days),
                tasks: [
                    {
                        title: 'Map high-yield topics and gather reference resources',
                        description: 'Analyze past papers and curriculum weighting to prioritize critical topics.',
                        estimated_minutes: 90,
                        priority: 'high',
                        due_date: getDateOffset(Math.floor(stage1Days * 0.4))
                    },
                    {
                        title: 'Complete diagnostic benchmark quiz & weakness audit',
                        description: 'Identify current baseline knowledge gaps before starting deep revision.',
                        estimated_minutes: 60,
                        priority: 'high',
                        due_date: getDateOffset(stage1Days)
                    }
                ]
            },
            {
                title: 'Phase 2: Deep Concept Mastery & Problem Sets',
                description: 'Work through intensive chapter-by-chapter exercises, active recall flashcards, and algorithmic practice.',
                order_index: 2,
                target_date: getDateOffset(stage2Days),
                tasks: [
                    {
                        title: 'Solve primary problem sets & chapter exercises',
                        description: 'Engage in active problem solving and code implementation for core theoretical modules.',
                        estimated_minutes: 150,
                        priority: 'high',
                        due_date: getDateOffset(stage1Days + Math.floor((stage2Days - stage1Days) * 0.5))
                    },
                    {
                        title: 'Create active recall summary cheat sheets & flashcards',
                        description: 'Synthesize formulas, algorithms, and key theorems for spaced repetition.',
                        estimated_minutes: 90,
                        priority: 'medium',
                        due_date: getDateOffset(stage2Days)
                    }
                ]
            },
            {
                title: 'Phase 3: Timed Mock Exams, Error Remediation & Final Review',
                description: 'Simulate realistic exam conditions, eliminate recurring mistakes, and achieve peak readiness.',
                order_index: 3,
                target_date: getDateOffset(stage3Days),
                tasks: [
                    {
                        title: 'Execute full-length timed mock test with exam constraints',
                        description: 'Simulate strict time limits to test endurance and question pacing.',
                        estimated_minutes: 180,
                        priority: 'high',
                        due_date: getDateOffset(stage2Days + Math.floor((stage3Days - stage2Days) * 0.5))
                    },
                    {
                        title: 'Conduct thorough error log analysis and formula review',
                        description: 'Review every incorrect answer, re-solve failed questions, and finalize formula recall.',
                        estimated_minutes: 90,
                        priority: 'high',
                        due_date: getDateOffset(stage3Days)
                    }
                ]
            }
        ];
    } else {
        // Generic smart breakdown tailored to time & priority
        const stage1Days = Math.floor(totalDays * 0.33);
        const stage2Days = Math.floor(totalDays * 0.66);
        const stage3Days = totalDays;

        milestones = [
            {
                title: `Stage 1: Research, Foundations & Preparation`,
                description: `Establish core scope and initial execution baseline for "${goal.title}".`,
                order_index: 1,
                target_date: getDateOffset(stage1Days),
                tasks: [
                    {
                        title: 'Define scope, benchmarks and required resources',
                        description: 'Gather documentation, study material or setup prerequisites.',
                        estimated_minutes: 90,
                        priority: 'high',
                        due_date: getDateOffset(Math.floor(stage1Days * 0.4))
                    },
                    {
                        title: 'Complete foundational practice sessions',
                        description: 'Establish initial progress and log initial velocity.',
                        estimated_minutes: 120,
                        priority: 'medium',
                        due_date: getDateOffset(stage1Days)
                    }
                ]
            },
            {
                title: `Stage 2: Core Execution & Focused Practice`,
                description: 'Execute major components and track progress against scheduled targets.',
                order_index: 2,
                target_date: getDateOffset(stage2Days),
                tasks: [
                    {
                        title: 'Execute primary milestone deliverables',
                        description: 'Deep work on the critical path of the goal.',
                        estimated_minutes: 180,
                        priority: 'high',
                        due_date: getDateOffset(stage1Days + Math.floor((stage2Days - stage1Days) * 0.5))
                    },
                    {
                        title: 'Mid-term evaluation and checkpoint review',
                        description: 'Evaluate quality, benchmark performance, and log actual time spent.',
                        estimated_minutes: 90,
                        priority: 'medium',
                        due_date: getDateOffset(stage2Days)
                    }
                ]
            },
            {
                title: `Stage 3: Refinement, Review & Completion`,
                description: 'Finalize outputs, perform quality polish, and celebrate achievement.',
                order_index: 3,
                target_date: getDateOffset(stage3Days),
                tasks: [
                    {
                        title: 'Refine and polish final outcomes',
                        description: 'Review against initial objectives and correct discrepancies.',
                        estimated_minutes: 120,
                        priority: 'high',
                        due_date: getDateOffset(stage2Days + Math.floor((stage3Days - stage2Days) * 0.6))
                    },
                    {
                        title: 'Final review and milestone celebration',
                        description: 'Archive completed goal, log retrospective notes, and claim milestone XP.',
                        estimated_minutes: 60,
                        priority: 'medium',
                        due_date: getDateOffset(stage3Days)
                    }
                ]
            }
        ];
    }

    const totalEstimatedMinutes = milestones.reduce(
        (acc, m) => acc + m.tasks.reduce((tAcc, t) => tAcc + (t.estimated_minutes || 60), 0),
        0
    );

    const proposal = {
        goal_summary: `Structured execution plan for "${goal.title}" based on ${hoursPerWeek} hrs/week over ${Math.round(totalDays / 7)} weeks.`,
        recommended_total_hours: Math.round(totalEstimatedMinutes / 60),
        milestones
    };

    validateProposalSchema(proposal);
    return proposal;
}

/**
 * Generates an adaptive replan proposal when progress signals indicate a deviation.
 */
function generateAdaptiveReplan({ goal, overdueTasks, pendingTasks, completedTasks, deviationStats }) {
    const now = new Date();
    const getDateOffset = (days) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    // Identify adjustments
    const adjustments = [];
    let rescheduleCounter = 1;

    // Reschedule overdue tasks
    for (const task of overdueTasks) {
        const newDueDate = getDateOffset(rescheduleCounter * 2);
        rescheduleCounter++;
        adjustments.push({
            taskId: task.id,
            title: task.title,
            action: 'reschedule',
            oldDueDate: task.due_date,
            newDueDate,
            reason: 'Task overdue; shifted forward into upcoming open sprint window.',
            splitSuggested: (task.estimated_minutes || 60) > 120 ? true : false,
            suggestedSubtasks: (task.estimated_minutes || 60) > 120 ? [
                { title: `${task.title} - Part 1 (Core)`, estimated_minutes: Math.round(task.estimated_minutes / 2) },
                { title: `${task.title} - Part 2 (Verification)`, estimated_minutes: Math.round(task.estimated_minutes / 2) }
            ] : []
        });
    }

    // Rebalance pending tasks to prevent cognitive overload
    for (const task of pendingTasks.slice(0, 3)) {
        if (!adjustments.some(a => a.taskId === task.id)) {
            adjustments.push({
                taskId: task.id,
                title: task.title,
                action: 'rebalance',
                oldDueDate: task.due_date,
                newDueDate: getDateOffset(rescheduleCounter * 3),
                reason: 'Rebalanced to align with realistic weekly capacity.',
                splitSuggested: false
            });
            rescheduleCounter++;
        }
    }

    return {
        goal_id: goal.id,
        goal_title: goal.title,
        analysis: {
            overdue_count: overdueTasks.length,
            completed_count: completedTasks.length,
            pending_count: pendingTasks.length,
            deviation_summary: deviationStats.reason || 'Tasks have fallen behind the baseline schedule.'
        },
        recommendation: `AI replanning suggests spreading overdue tasks over the next ${Math.max(3, rescheduleCounter * 2)} days and decomposing high-effort items into focused sessions.`,
        suggested_adjustments: adjustments
    };
}

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen2.5:3b';
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

/**
 * Checks connectivity to the local Ollama server
 */
async function checkOllamaStatus() {
    try {
        const res = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
            signal: AbortSignal.timeout(3000)
        });
        if (!res.ok) return { online: false, error: `HTTP ${res.status}` };
        const data = await res.json();
        const models = (data.models || []).map(m => m.name);
        return {
            online: true,
            model: OLLAMA_MODEL,
            installedModels: models,
            modelAvailable: models.some(m => m.startsWith(OLLAMA_MODEL) || m.includes(OLLAMA_MODEL))
        };
    } catch (err) {
        return { online: false, error: err.message };
    }
}

let cachedGroqModels = null;

/**
 * Fetches the live, active models authorized for this Groq API key
 */
async function getAvailableGroqModels() {
    if (cachedGroqModels && cachedGroqModels.length > 0) return cachedGroqModels;
    const apiKey = (process.env.GROQ_API_KEY || '').trim();
    if (!apiKey) return [];
    try {
        const res = await fetch('https://api.groq.com/openai/v1/models', {
            headers: { 'Authorization': `Bearer ${apiKey}` },
            signal: AbortSignal.timeout(6000)
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && Array.isArray(data.data)) {
            cachedGroqModels = data.data.map(m => m.id);
            console.log('[Groq API] Live authorized models on this key:', cachedGroqModels);
            return cachedGroqModels;
        } else {
            console.error('[Groq API] Error fetching /v1/models:', res.status, data);
        }
    } catch (e) {
        console.warn('[Groq API] Failed to query /v1/models:', e.message);
    }
    return [];
}

/**
 * Checks connectivity to Groq Cloud API
 */
async function checkGroqStatus() {
    const apiKey = (process.env.GROQ_API_KEY || '').trim();
    if (!apiKey) {
        return { configured: false, online: false };
    }
    const models = await getAvailableGroqModels();
    return {
        configured: true,
        online: models.length > 0,
        model: models[0] || GROQ_MODEL,
        availableModels: models,
        error: models.length === 0 ? 'No models returned from Groq API' : null
    };
}

/**
 * Aggregates AI service status across Groq Cloud and Local Ollama
 */
async function checkAIStatus() {
    const groq = await checkGroqStatus();
    const ollama = await checkOllamaStatus();
    const activeProvider = (groq.configured && groq.online) ? 'groq' : (ollama.online ? 'ollama' : 'heuristic');

    return {
        online: groq.online || ollama.online,
        activeProvider,
        groq,
        ollama
    };
}

/**
 * Helper to robustly extract and auto-repair broken/unterminated JSON from LLM outputs
 */
function repairAndParseJSON(raw) {
    let rawText = (raw || '').trim();
    if (rawText.startsWith('```')) {
        rawText = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    }
    const firstBrace = rawText.indexOf('{');
    const lastBrace = rawText.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        if (firstBrace > 0 || lastBrace < rawText.length - 1) {
            rawText = rawText.substring(firstBrace, lastBrace + 1);
        }
    }

    try {
        return JSON.parse(rawText);
    } catch (initialErr) {
        let repaired = rawText;
        let inString = false;
        for (let i = 0; i < repaired.length; i++) {
            if (repaired[i] === '"' && (i === 0 || repaired[i - 1] !== '\\')) {
                inString = !inString;
            }
        }
        if (inString) repaired += '"';

        const stack = [];
        let inS = false;
        for (let i = 0; i < repaired.length; i++) {
            const ch = repaired[i];
            if (ch === '"' && (i === 0 || repaired[i - 1] !== '\\')) inS = !inS;
            if (!inS) {
                if (ch === '{' || ch === '[') stack.push(ch);
                else if (ch === '}' && stack[stack.length - 1] === '{') stack.pop();
                else if (ch === ']' && stack[stack.length - 1] === '[') stack.pop();
            }
        }
        while (stack.length > 0) {
            const top = stack.pop();
            if (top === '{') repaired += '}';
            else if (top === '[') repaired += ']';
        }
        return JSON.parse(repaired);
    }
}

/**
 * Helper to call Groq Chat Completion API with dynamic model selection
 */
async function callGroqChat(messages, options = {}) {
    const apiKey = (process.env.GROQ_API_KEY || '').trim();
    if (!apiKey) {
        throw new Error('GROQ_API_KEY is not configured in backend/.env');
    }

    const liveModels = await getAvailableGroqModels();
    let model = options.model || process.env.GROQ_MODEL || GROQ_MODEL;

    // If requested model is not in the live authorized list, auto-select from live models
    if (liveModels.length > 0 && !liveModels.includes(model)) {
        const chatModels = liveModels.filter(m => !m.includes('whisper') && !m.includes('guard'));
        const autoSelected = chatModels.find(m => m.includes('qwen'))
            || chatModels.find(m => m.includes('gpt-oss-120b'))
            || chatModels.find(m => m.includes('gpt-oss-20b'))
            || chatModels.find(m => m.includes('allam'))
            || chatModels[0]
            || liveModels[0];

        console.log(`[Groq API] Model "${model}" not found in account list. Auto-selected active model: "${autoSelected}"`);
        model = autoSelected;
    }

    const payload = {
        model,
        messages,
        response_format: { type: "json_object" },
        temperature: options.temperature || 0.3,
        max_tokens: options.max_tokens || 3500
    };

    let response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(60000)
    });

    if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        throw new Error(`Groq API returned HTTP ${response.status}: ${errorText || response.statusText}`);
    }

    const data = await response.json();
    return {
        content: data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '',
        model
    };
}

/**
 * Generates structured plan proposal using local Ollama model (Qwen 2.5)
 * Dynamically calibrates milestone count (2 to 8 phases) based on depth and duration.
 */
async function generateOllamaPlan(goal, preferences = {}) {
    const hoursPerWeek = goal.available_hours_per_week || 10;
    const targetDate = goal.target_date || new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];

    const targetDateObj = goal.target_date ? new Date(goal.target_date) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    const now = new Date();
    const totalDays = Math.max(7, Math.ceil((targetDateObj - now) / (1000 * 60 * 60 * 24)));
    const totalWeeks = Math.max(1, Math.round(totalDays / 7));
    const totalHoursBudget = Math.round(totalWeeks * hoursPerWeek);

    const studyTime = preferences.preferred_study_time || 'evening';
    const focusHours = preferences.daily_focus_hours || 3;
    const breakInterval = preferences.break_interval_minutes || 45;

    const getDateOffset = (dayOffset) => {
        const d = new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
        return d.toISOString().split('T')[0];
    };

    const systemPrompt = `You are CogniPlan AI, an intelligent personal productivity and planning engine.
Decompose the user's goal into an authentic, expert-level execution roadmap.

Goal Title: "${goal.title}"
Description: "${goal.description || 'N/A'}"
Weekly Hours Budget: ${hoursPerWeek} hours/week (Total capacity ~${totalHoursBudget} hours across ${totalWeeks} weeks)
Target Completion Date: ${targetDate}
Today's Date: ${today}

USER PERSONAL EXECUTION CONSTRAINTS:
- Preferred Study/Work Window: ${studyTime}
- Daily Focus Capacity: ~${focusHours} hours/day
- Focus Sprint Cadence: ${breakInterval} minutes (Pomodoro interval)
Calibrate individual task estimated_minutes to comfortably fit into their ${breakInterval}-minute focus sessions.

DYNAMIC PHASE DEPTH (FLEXIBLE 2 TO 8 PHASES):
You have complete architectural autonomy to choose the EXACT number of phases (between 2 and 8 milestones) based on the depth, complexity, and timeframe of this goal:
- Short / Sprint Goals (1 to 3 weeks, e.g. "Setup Docker on Windows" or "Learn Git basics"): 2 to 3 focused phases.
- Medium Goals (4 to 8 weeks, e.g. "React & Redux Mastery" or "4-Week Fitness Cut"): 3 to 5 structured phases.
- Comprehensive / Deep Roadmaps (9 to 24+ weeks, e.g. "12-Week Full Stack Roadmap", "Complete Civil Services / GATE Exam Syllabus"): 6 to 8 deep progressive phases covering complete domain mastery.

Do NOT force a rigid 3-phase template! If a goal requires 6, 7, or 8 phases to be thorough, create 6, 7, or 8 phases. If a simple goal only needs 2 phases, create 2 phases.

STRICT JSON OUTPUT REQUIREMENT (output pure JSON with no markdown formatting, no code blocks):
{
  "goal_summary": "Concise 1-2 sentence executive summary of the roadmap and depth strategy",
  "recommended_total_hours": ${totalHoursBudget},
  "milestones": [
    {
      "title": "Phase 1: [Descriptive Milestone Title]",
      "description": "Clear objective of this phase",
      "order_index": 1,
      "target_date": "${getDateOffset(Math.round(totalDays * 0.25))}",
      "tasks": [
        {
          "title": "Specific task title",
          "description": "Actionable instructions",
          "estimated_minutes": 60,
          "priority": "high",
          "due_date": "${getDateOffset(3)}"
        },
        {
          "title": "Another task title",
          "description": "Actionable instructions",
          "estimated_minutes": 90,
          "priority": "medium",
          "due_date": "${getDateOffset(7)}"
        }
      ]
    },
    {
      "title": "Phase 2: [Next Progression Title]",
      "description": "Clear objective of this phase",
      "order_index": 2,
      "target_date": "${getDateOffset(Math.round(totalDays * 0.5))}",
      "tasks": [
        {
          "title": "Action item",
          "description": "Short instructions",
          "estimated_minutes": 90,
          "priority": "high",
          "due_date": "${getDateOffset(Math.round(totalDays * 0.4))}"
        }
      ]
    }
  ]
}

Rules:
1. Dynamically generate anywhere from 2 to 8 milestones as appropriate for the depth of the topic.
2. Each milestone MUST contain 2 to 4 distinct, concrete executable tasks.
3. Order indices must be sequential: 1, 2, 3, ... N.
4. Each milestone target_date and task due_date must be spaced chronologically between ${today} and ${targetDate}.
5. Priority must strictly be "low", "medium", or "high".
6. estimated_minutes must be realistic numbers between 30 and 180.`;

    const payload = {
        model: OLLAMA_MODEL,
        prompt: systemPrompt,
        format: "json",
        stream: false,
        keep_alive: "15m",
        options: {
            temperature: 0.3,
            num_predict: 2048 // Generous token runway to accommodate up to 8 full phases with tasks
        }
    };

    console.log(`[AI Engine] Dispatching plan request to local Ollama (${OLLAMA_MODEL}) at ${OLLAMA_BASE_URL}...`);
    const startTime = Date.now();

    const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(240000) // 240s to allow deeper multi-phase generation
    });

    if (!response.ok) {
        throw new Error(`Ollama returned HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    const durationSec = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`[AI Engine] Received Ollama response in ${durationSec}s (${data.eval_count || 0} tokens generated).`);

    let parsedProposal;
    try {
        parsedProposal = repairAndParseJSON(data.response);
    } catch (parseErr) {
        throw new Error('Failed to parse Ollama JSON: ' + parseErr.message);
    }

    // Auto-repair & normalize common LLM variations
    if (parsedProposal.plan && typeof parsedProposal.plan === 'object') {
        parsedProposal = parsedProposal.plan;
    }

    // Map 'phases' or 'stages' to 'milestones'
    if (!parsedProposal.milestones) {
        parsedProposal.milestones = parsedProposal.phases || parsedProposal.stages || [];
    }

    if (!Array.isArray(parsedProposal.milestones) || parsedProposal.milestones.length === 0) {
        throw new Error('LLM generated zero milestones');
    }

    const milestoneCount = parsedProposal.milestones.length;

    // Dynamically normalize and chronologically space any number of milestones (2 to 8+)
    parsedProposal.milestones.forEach((m, mIdx) => {
        m.title = m.title || `Phase ${mIdx + 1}: Execution Phase`;
        m.order_index = mIdx + 1;

        // Auto-assign proportional target dates if missing or out of bounds
        const phaseFraction = (mIdx + 1) / milestoneCount;
        const autoTargetDate = getDateOffset(Math.round(totalDays * phaseFraction));
        m.target_date = m.target_date || autoTargetDate;

        // Map 'steps', 'subtasks', 'items' to 'tasks'
        if (!m.tasks) {
            m.tasks = m.steps || m.subtasks || m.items || [];
        }

        if (!Array.isArray(m.tasks) || m.tasks.length === 0) {
            m.tasks = [{
                title: `Key deliverable for ${m.title}`,
                description: 'Core implementation task',
                estimated_minutes: 60,
                priority: 'high',
                due_date: m.target_date
            }];
        }

        const taskCount = m.tasks.length;
        m.tasks.forEach((t, tIdx) => {
            t.title = t.title || 'Action task';
            // Parse minutes if given as string like "90 mins" or "1.5 hours"
            if (typeof t.estimated_minutes === 'string') {
                const match = t.estimated_minutes.match(/\d+/);
                t.estimated_minutes = match ? parseInt(match[0], 10) : 60;
            } else if (typeof t.estimated_minutes !== 'number') {
                t.estimated_minutes = 60;
            }

            // Normalize priority
            const p = String(t.priority || 'medium').toLowerCase();
            if (['low', 'medium', 'high'].includes(p)) {
                t.priority = p;
            } else if (p.includes('crit') || p.includes('urgent')) {
                t.priority = 'high';
            } else {
                t.priority = 'medium';
            }

            // Spaced task due date within the milestone window
            const prevPhaseFraction = mIdx / milestoneCount;
            const taskFraction = prevPhaseFraction + ((tIdx + 1) / taskCount) * (1 / milestoneCount);
            t.due_date = t.due_date || getDateOffset(Math.min(totalDays, Math.round(totalDays * taskFraction)));
        });
    });

    // Calculate total hours
    const totalMinutes = parsedProposal.milestones.reduce((acc, m) => 
        acc + (m.tasks || []).reduce((tAcc, t) => tAcc + (t.estimated_minutes || 60), 0), 0
    );
    parsedProposal.recommended_total_hours = Math.round(totalMinutes / 60);
    parsedProposal.goal_summary = parsedProposal.goal_summary || `AI-generated roadmap for "${goal.title}"`;

    validateProposalSchema(parsedProposal);

    parsedProposal.provider = `ollama:${OLLAMA_MODEL}`;
    parsedProposal.generation_time_seconds = parseFloat(durationSec);

    return parsedProposal;
}

/**
 * Generates plan using Groq Cloud API (Llama 3.3 70B - Lightning Fast)
 */
async function generateGroqPlan(goal, preferences = {}) {
    const hoursPerWeek = goal.available_hours_per_week || 10;
    const targetDate = goal.target_date || new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];

    const targetDateObj = goal.target_date ? new Date(goal.target_date) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    const now = new Date();
    const totalDays = Math.max(7, Math.ceil((targetDateObj - now) / (1000 * 60 * 60 * 24)));
    const totalWeeks = Math.max(1, Math.round(totalDays / 7));
    const totalHoursBudget = Math.round(totalWeeks * hoursPerWeek);

    const studyTime = preferences.preferred_study_time || 'evening';
    const focusHours = preferences.daily_focus_hours || 3;
    const breakInterval = preferences.break_interval_minutes || 45;

    const getDateOffset = (dayOffset) => {
        const d = new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
        return d.toISOString().split('T')[0];
    };

    const systemPrompt = `You are CogniPlan AI, an intelligent personal productivity and planning engine.
Decompose the user's goal into an authentic, expert-level execution roadmap.

Goal Title: "${goal.title}"
Description: "${goal.description || 'N/A'}"
Weekly Hours Budget: ${hoursPerWeek} hours/week (Total capacity ~${totalHoursBudget} hours across ${totalWeeks} weeks)
Target Completion Date: ${targetDate}
Today's Date: ${today}

USER PERSONAL EXECUTION CONSTRAINTS:
- Preferred Study/Work Window: ${studyTime}
- Daily Focus Capacity: ~${focusHours} hours/day
- Focus Sprint Cadence: ${breakInterval} minutes (Pomodoro interval)
Calibrate individual task estimated_minutes to comfortably fit into their ${breakInterval}-minute focus sessions.

DYNAMIC PHASE DEPTH (FLEXIBLE 2 TO 8 PHASES):
You have complete architectural autonomy to choose the EXACT number of phases (between 2 and 8 milestones) based on the depth, complexity, and timeframe of this goal:
- Short / Sprint Goals (1 to 3 weeks): 2 to 3 focused phases.
- Medium Goals (4 to 8 weeks): 3 to 5 structured phases.
- Comprehensive / Deep Roadmaps (9 to 24+ weeks): 6 to 8 deep progressive phases covering complete domain mastery.

Do NOT force a rigid 3-phase template! If a goal requires 6, 7, or 8 phases to be thorough, create 6, 7, or 8 phases. If a simple goal only needs 2 phases, create 2 phases.

STRICT JSON OUTPUT REQUIREMENT (pure JSON only, no markdown, no code blocks):
{
  "goal_summary": "Concise 1-2 sentence executive summary of the roadmap and depth strategy",
  "recommended_total_hours": ${totalHoursBudget},
  "milestones": [
    {
      "title": "Phase 1: [Descriptive Milestone Title]",
      "description": "Clear objective of this phase",
      "order_index": 1,
      "target_date": "${getDateOffset(Math.round(totalDays * 0.25))}",
      "tasks": [
        {
          "title": "Specific task title",
          "description": "Actionable instructions",
          "estimated_minutes": 60,
          "priority": "high",
          "due_date": "${getDateOffset(3)}"
        }
      ]
    }
  ]
}

Rules:
1. Return pure valid JSON only (no markdown, no backticks).
2. Every milestone must have a descriptive title and 1 to 4 actionable tasks.
3. Every task must specify estimated_minutes (integer), priority ('low', 'medium', or 'high'), and due_date (YYYY-MM-DD on or after today).
4. Order of order_index must be consecutive integers starting at 1.`;

    const modelName = process.env.GROQ_MODEL || GROQ_MODEL;
    console.log(`[AI Engine] Dispatching plan request to Groq Cloud (${modelName})...`);
    const startTime = Date.now();

    const groqRes = await callGroqChat([
        { role: 'system', content: 'You are CogniPlan AI, an elite productivity planning engine that strictly outputs valid JSON conforming to the requested schema.' },
        { role: 'user', content: systemPrompt }
    ]);

    const durationSec = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`[AI Engine] Received Groq response in ${durationSec}s!`);

    let parsedProposal;
    try {
        parsedProposal = repairAndParseJSON(groqRes.content);
    } catch (parseErr) {
        throw new Error('Failed to parse Groq JSON: ' + parseErr.message);
    }

    if (parsedProposal.plan && typeof parsedProposal.plan === 'object') {
        parsedProposal = parsedProposal.plan;
    }
    if (!parsedProposal.milestones) {
        parsedProposal.milestones = parsedProposal.phases || parsedProposal.stages || [];
    }
    if (!Array.isArray(parsedProposal.milestones) || parsedProposal.milestones.length === 0) {
        throw new Error('Groq output did not contain milestones or phases');
    }

    const milestoneCount = parsedProposal.milestones.length;

    parsedProposal.milestones.forEach((m, mIdx) => {
        m.title = m.title || `Phase ${mIdx + 1}: Execution Phase`;
        m.order_index = mIdx + 1;

        const phaseFraction = (mIdx + 1) / milestoneCount;
        const autoTargetDate = getDateOffset(Math.round(totalDays * phaseFraction));
        m.target_date = m.target_date || autoTargetDate;

        if (!m.tasks) {
            m.tasks = m.steps || m.subtasks || m.items || [];
        }
        if (!Array.isArray(m.tasks) || m.tasks.length === 0) {
            m.tasks = [{
                title: `Key deliverable for ${m.title}`,
                description: 'Core implementation task',
                estimated_minutes: 60,
                priority: 'high',
                due_date: m.target_date
            }];
        }

        const taskCount = m.tasks.length;
        m.tasks.forEach((t, tIdx) => {
            t.title = t.title || 'Action task';
            if (typeof t.estimated_minutes === 'string') {
                const match = t.estimated_minutes.match(/\d+/);
                t.estimated_minutes = match ? parseInt(match[0], 10) : 60;
            } else if (typeof t.estimated_minutes !== 'number') {
                t.estimated_minutes = 60;
            }

            const p = String(t.priority || 'medium').toLowerCase();
            if (['low', 'medium', 'high'].includes(p)) {
                t.priority = p;
            } else if (p.includes('crit') || p.includes('urgent')) {
                t.priority = 'high';
            } else {
                t.priority = 'medium';
            }

            const prevPhaseFraction = mIdx / milestoneCount;
            const taskFraction = prevPhaseFraction + ((tIdx + 1) / taskCount) * (1 / milestoneCount);
            t.due_date = t.due_date || getDateOffset(Math.min(totalDays, Math.round(totalDays * taskFraction)));
        });
    });

    const totalMinutes = parsedProposal.milestones.reduce((acc, m) => 
        acc + (m.tasks || []).reduce((tAcc, t) => tAcc + (t.estimated_minutes || 60), 0), 0
    );
    parsedProposal.recommended_total_hours = Math.round(totalMinutes / 60);
    parsedProposal.goal_summary = parsedProposal.goal_summary || `AI-generated roadmap for "${goal.title}"`;

    validateProposalSchema(parsedProposal);

    parsedProposal.provider = `groq:${groqRes.model}`;
    parsedProposal.generation_time_seconds = parseFloat(durationSec);

    return parsedProposal;
}

/**
 * Master AI Coordinator: Attempts Groq Cloud -> Local Ollama -> Deterministic Fallback
 */
async function generateAIPlan(goal, preferences = {}) {
    const isGroqConfigured = Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim() !== '');

    // 1. Try Groq Cloud first if configured
    if (isGroqConfigured) {
        try {
            return await generateGroqPlan(goal, preferences);
        } catch (groqErr) {
            console.warn(`[AI Engine] Groq Cloud failed (${groqErr.message}). Falling back to local Ollama...`);
        }
    }

    // 2. Try Local Ollama second
    try {
        const plan = await generateOllamaPlan(goal, preferences);
        return plan;
    } catch (err) {
        console.warn(`[AI Engine] Local Ollama unavailable or failed (${err.message}).`);
    }

    // 3. Fall back to Deterministic Heuristic Engine
    console.log(`[AI Engine] Seamlessly falling back to deterministic heuristic engine...`);
    const fallback = generateDeterministicPlan(goal, preferences);
    fallback.provider = 'heuristic_fallback';
    fallback.fallback_reason = 'Cloud API & Local Ollama unavailable';
    return fallback;
}

/**
 * Generates adaptive replan using Groq Cloud API
 */
async function generateGroqReplan({ goal, overdueTasks = [], pendingTasks = [], completedTasks = [], deviationStats = {} }) {
    const today = new Date().toISOString().split('T')[0];
    const getDateOffset = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const slippedSummary = overdueTasks.map(t => 
        `- Task ID: ${t.id} | "${t.title}" | Original Due: ${t.due_date || 'N/A'} | Est: ${t.estimated_minutes || 60}m | Priority: ${t.priority}`
    ).join('\n');

    const upcomingSummary = pendingTasks.slice(0, 4).map(t => 
        `- Task ID: ${t.id} | "${t.title}" | Due: ${t.due_date || 'N/A'} | Est: ${t.estimated_minutes || 60}m`
    ).join('\n');

    const systemPrompt = `You are CogniPlan AI, an intelligent adaptive replanning and recovery engine.
A user is executing the goal "${goal.title}" (${goal.available_hours_per_week || 10} hrs/week).
The deterministic deviation engine has flagged that their execution has slipped behind schedule.

PROGRESS FRICTION DIAGNOSIS:
- Slipped/Overdue Tasks (${overdueTasks.length}):
${slippedSummary || 'None directly overdue'}
- Upcoming Pending Tasks:
${upcomingSummary || 'None pending'}
- Completion Rate: ${deviationStats.completionRate || 0}% (Expected: ${deviationStats.expectedTimeProgress || 0}%)
- Deviation Reason: ${deviationStats.reason || 'Tasks have fallen behind baseline'}
- Today's Date: ${today}

RECOVERY OBJECTIVES:
1. Provide an empathetic, constructive diagnosis explaining why the schedule broke and how to recover.
2. For every overdue task, assign a realistic new due_date starting from tomorrow (${getDateOffset(1)}).
3. If an overdue task has estimated_minutes > 90, propose decomposing it into 2 focused, domain-specific subtasks to eliminate execution friction.
4. Rebalance the top upcoming pending tasks so the user is not hit with an avalanche of simultaneous work.

STRICT JSON OUTPUT REQUIREMENT (pure JSON only, no markdown, no code blocks):
{
  "goal_id": ${goal.id},
  "goal_title": "${goal.title}",
  "analysis": {
    "overdue_count": ${overdueTasks.length},
    "completed_count": ${completedTasks.length},
    "pending_count": ${pendingTasks.length},
    "deviation_summary": "Concise 1-2 sentence diagnosis of why progress lagged",
    "root_cause": "Key friction point (e.g. oversized tasks, unrealistic sprint pacing)"
  },
  "recommendation": "Actionable, motivating 1-2 sentence recovery strategy",
  "suggested_adjustments": [
    {
      "taskId": 1,
      "title": "Exact task title",
      "action": "reschedule",
      "oldDueDate": "YYYY-MM-DD",
      "newDueDate": "${getDateOffset(2)}",
      "reason": "Specific reason for this schedule shift",
      "splitSuggested": false,
      "suggestedSubtasks": []
    }
  ]
}

Rules:
1. Every overdue task MUST appear in suggested_adjustments with its exact numeric taskId.
2. If splitSuggested is true, suggestedSubtasks must contain 2 objects: {"title": string, "estimated_minutes": number}.
3. All newDueDate values must be on or after ${today}.`;

    const modelName = process.env.GROQ_MODEL || GROQ_MODEL;
    console.log(`[AI Engine] Dispatching adaptive replan to Groq Cloud (${modelName})...`);
    const startTime = Date.now();

    const groqRes = await callGroqChat([
        { role: 'system', content: 'You are CogniPlan AI, an intelligent recovery and replanning engine. Output strictly valid JSON.' },
        { role: 'user', content: systemPrompt }
    ]);

    const durationSec = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`[AI Engine] Received Groq adaptive replan in ${durationSec}s!`);

    let parsed;
    try {
        parsed = repairAndParseJSON(groqRes.content);
    } catch {
        parsed = {};
    }

    parsed.goal_id = goal.id;
    parsed.goal_title = goal.title;
    parsed.analysis = parsed.analysis || {};
    parsed.analysis.overdue_count = overdueTasks.length;
    parsed.analysis.completed_count = completedTasks.length;
    parsed.analysis.pending_count = pendingTasks.length;
    parsed.analysis.deviation_summary = parsed.analysis.deviation_summary || deviationStats.reason || 'Tasks have fallen behind schedule.';

    parsed.suggested_adjustments = Array.isArray(parsed.suggested_adjustments) ? parsed.suggested_adjustments : [];

    overdueTasks.forEach((t, idx) => {
        let adj = parsed.suggested_adjustments.find(a => Number(a.taskId) === Number(t.id));
        if (!adj) {
            adj = {
                taskId: t.id,
                title: t.title,
                action: 'reschedule',
                oldDueDate: t.due_date,
                newDueDate: getDateOffset((idx + 1) * 2),
                reason: 'Rescheduled into upcoming open sprint window.',
                splitSuggested: (t.estimated_minutes || 60) > 120,
                suggestedSubtasks: (t.estimated_minutes || 60) > 120 ? [
                    { title: `${t.title} - Core Execution`, estimated_minutes: Math.round(t.estimated_minutes / 2) },
                    { title: `${t.title} - Review & Polish`, estimated_minutes: Math.round(t.estimated_minutes / 2) }
                ] : []
            };
            parsed.suggested_adjustments.push(adj);
        } else {
            adj.taskId = t.id;
            adj.title = t.title;
            adj.oldDueDate = t.due_date;
            adj.newDueDate = adj.newDueDate || getDateOffset((idx + 1) * 2);
        }
    });

    parsed.provider = `groq:${groqRes.model}`;
    parsed.generation_time_seconds = parseFloat(durationSec);

    return parsed;
}

/**
 * Generates an intelligent, AI-driven adaptive replan using local Ollama (Qwen 2.5)
 */
async function generateOllamaReplan({ goal, overdueTasks = [], pendingTasks = [], completedTasks = [], deviationStats = {} }) {
    const today = new Date().toISOString().split('T')[0];
    const getDateOffset = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const slippedSummary = overdueTasks.map(t => 
        `- Task ID: ${t.id} | "${t.title}" | Original Due: ${t.due_date || 'N/A'} | Est: ${t.estimated_minutes || 60}m | Priority: ${t.priority}`
    ).join('\n');

    const upcomingSummary = pendingTasks.slice(0, 4).map(t => 
        `- Task ID: ${t.id} | "${t.title}" | Due: ${t.due_date || 'N/A'} | Est: ${t.estimated_minutes || 60}m`
    ).join('\n');

    const systemPrompt = `You are CogniPlan AI, an intelligent adaptive replanning and recovery engine.
A user is executing the goal "${goal.title}" (${goal.available_hours_per_week || 10} hrs/week).
The deterministic deviation engine has flagged that their execution has slipped behind schedule.

PROGRESS FRICTION DIAGNOSIS:
- Slipped/Overdue Tasks (${overdueTasks.length}):
${slippedSummary || 'None directly overdue'}
- Upcoming Pending Tasks:
${upcomingSummary || 'None pending'}
- Completion Rate: ${deviationStats.completionRate || 0}% (Expected: ${deviationStats.expectedTimeProgress || 0}%)
- Deviation Reason: ${deviationStats.reason || 'Tasks have fallen behind baseline'}
- Today's Date: ${today}

RECOVERY OBJECTIVES:
1. Provide an empathetic, constructive diagnosis explaining why the schedule broke and how to recover.
2. For every overdue task, assign a realistic new due_date starting from tomorrow (${getDateOffset(1)}).
3. If an overdue task has estimated_minutes > 90, propose decomposing it into 2 focused, domain-specific subtasks to eliminate execution friction.
4. Rebalance the top upcoming pending tasks so the user is not hit with an avalanche of simultaneous work.

STRICT JSON OUTPUT REQUIREMENT (pure JSON only, no markdown, no code blocks):
{
  "goal_id": ${goal.id},
  "goal_title": "${goal.title}",
  "analysis": {
    "overdue_count": ${overdueTasks.length},
    "completed_count": ${completedTasks.length},
    "pending_count": ${pendingTasks.length},
    "deviation_summary": "Concise 1-2 sentence diagnosis of why progress lagged",
    "root_cause": "Key friction point (e.g. oversized tasks, unrealistic sprint pacing)"
  },
  "recommendation": "Actionable, motivating 1-2 sentence recovery strategy",
  "suggested_adjustments": [
    {
      "taskId": 1,
      "title": "Exact task title",
      "action": "reschedule",
      "oldDueDate": "YYYY-MM-DD",
      "newDueDate": "${getDateOffset(2)}",
      "reason": "Specific reason for this schedule shift",
      "splitSuggested": false,
      "suggestedSubtasks": []
    }
  ]
}

Rules:
1. Every overdue task MUST appear in suggested_adjustments with its exact numeric taskId.
2. If splitSuggested is true, suggestedSubtasks must contain 2 objects: {"title": string, "estimated_minutes": number}.
3. All newDueDate values must be on or after ${today}.`;

    const payload = {
        model: OLLAMA_MODEL,
        prompt: systemPrompt,
        format: "json",
        stream: false,
        keep_alive: "15m",
        options: {
            temperature: 0.3,
            num_predict: 1200
        }
    };

    console.log(`[AI Engine] Dispatching adaptive replan to local Ollama (${OLLAMA_MODEL})...`);
    const startTime = Date.now();

    const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(180000)
    });

    if (!response.ok) {
        throw new Error(`Ollama returned HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    const durationSec = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`[AI Engine] Received adaptive replan from Ollama in ${durationSec}s.`);

    let parsed;
    try {
        parsed = repairAndParseJSON(data.response);
    } catch {
        parsed = {};
    }

    // Normalize output structure
    parsed.goal_id = goal.id;
    parsed.goal_title = goal.title;
    parsed.analysis = parsed.analysis || {};
    parsed.analysis.overdue_count = overdueTasks.length;
    parsed.analysis.completed_count = completedTasks.length;
    parsed.analysis.pending_count = pendingTasks.length;
    parsed.analysis.deviation_summary = parsed.analysis.deviation_summary || deviationStats.reason || 'Tasks have fallen behind schedule.';

    parsed.suggested_adjustments = Array.isArray(parsed.suggested_adjustments) ? parsed.suggested_adjustments : [];

    // Ensure all overdue tasks are accounted for
    overdueTasks.forEach((t, idx) => {
        let adj = parsed.suggested_adjustments.find(a => Number(a.taskId) === Number(t.id));
        if (!adj) {
            adj = {
                taskId: t.id,
                title: t.title,
                action: 'reschedule',
                oldDueDate: t.due_date,
                newDueDate: getDateOffset((idx + 1) * 2),
                reason: 'Rescheduled into upcoming open sprint window.',
                splitSuggested: (t.estimated_minutes || 60) > 120,
                suggestedSubtasks: (t.estimated_minutes || 60) > 120 ? [
                    { title: `${t.title} - Core Execution`, estimated_minutes: Math.round(t.estimated_minutes / 2) },
                    { title: `${t.title} - Review & Polish`, estimated_minutes: Math.round(t.estimated_minutes / 2) }
                ] : []
            };
            parsed.suggested_adjustments.push(adj);
        } else {
            adj.taskId = t.id;
            adj.title = t.title;
            adj.oldDueDate = t.due_date;
            adj.newDueDate = adj.newDueDate || getDateOffset((idx + 1) * 2);
        }
    });

    parsed.provider = `ollama:${OLLAMA_MODEL}`;
    parsed.generation_time_seconds = parseFloat(durationSec);

    return parsed;
}

/**
 * Master Replan Coordinator: Attempts Groq Cloud -> Local Ollama -> Deterministic Fallback
 */
async function generateAIReplan(context) {
    const isGroqConfigured = Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim() !== '');

    // 1. Try Groq Cloud first if configured
    if (isGroqConfigured) {
        try {
            return await generateGroqReplan(context);
        } catch (groqErr) {
            console.warn(`[AI Engine] Groq replan failed (${groqErr.message}). Falling back to local Ollama...`);
        }
    }

    // 2. Try Local Ollama second
    try {
        const replan = await generateOllamaReplan(context);
        return replan;
    } catch (err) {
        console.warn(`[AI Engine] Local Ollama replan failed (${err.message}).`);
    }

    // 3. Fall back to Deterministic Heuristic Engine
    console.log(`[AI Engine] Falling back to deterministic replanning engine...`);
    const fallback = generateAdaptiveReplan(context);
    fallback.provider = 'heuristic_fallback';
    fallback.fallback_reason = 'Cloud API & Local Ollama unavailable';
    return fallback;
}

module.exports = {
    validateProposalSchema,
    generateAIPlan,
    generateAIReplan,
    generateDeterministicPlan,
    generateAdaptiveReplan,
    checkAIStatus,
    checkOllamaStatus: checkAIStatus,
    checkGroqStatus
};
