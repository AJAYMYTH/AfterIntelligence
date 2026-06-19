import type { APIRoute } from 'astro';
import { supabase } from '../../../lib/supabase';

export const GET: APIRoute = async ({ locals }) => {
  const auth = locals.auth();
  const userId = auth.userId;
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  // Get the date 30 days ago
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const dateString = thirtyDaysAgo.toISOString();

  // Query usage logs for the last 30 days
  const { data: logs, error } = await supabase
    .from('usage_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('created_at', dateString)
    .order('created_at', { ascending: false });

  let logsList = logs || [];
  let monthlyCap = 10.00;

  if (!error) {
    // Fetch monthly spending cap from user settings or user profile if tables exist
    const { data: userProfile } = await supabase
      .from('users')
      .select('monthly_cap_usd')
      .eq('id', userId)
      .maybeSingle();

    if (userProfile?.monthly_cap_usd !== undefined) {
      monthlyCap = Number(userProfile.monthly_cap_usd);
    }
  } else {
    // Database query failed (e.g. tables not created yet), default to empty logs list
    logsList = [];
  }

  // Let's compute some aggregations on the server side to speed up the React UI:
  // 1. Total tokens this month (current calendar month or past 30 days, let's do calendar month)
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let totalTokensMonth = 0;
  let totalCostMonth = 0;
  let totalRequestsToday = 0;
  const modelCounts: Record<string, number> = {};

  const providerCosts: Record<string, number> = {
    openai: 0,
    anthropic: 0,
    google: 0,
    openrouter: 0,
    nvidia: 0,
    mistral: 0,
    cohere: 0,
  };

  logsList.forEach((log) => {
    const logDate = new Date(log.created_at);
    const totalTokens = (log.prompt_tokens || 0) + (log.completion_tokens || 0);

    // Track model usage
    modelCounts[log.model] = (modelCounts[log.model] || 0) + 1;

    // Filter for current month
    if (logDate >= startOfMonth) {
      totalTokensMonth += totalTokens;
      totalCostMonth += Number(log.cost_usd || 0);
    }

    // Filter for today
    if (logDate >= startOfDay) {
      totalRequestsToday += 1;
    }

    // Filter for provider costs (past 30 days)
    const provider = (log.provider || 'unknown').toLowerCase();
    if (provider in providerCosts) {
      providerCosts[provider] += Number(log.cost_usd || 0);
    } else {
      providerCosts[provider] = (providerCosts[provider] || 0) + Number(log.cost_usd || 0);
    }
  });

  // Find most used model
  let mostUsedModel = 'None';
  let maxCount = 0;
  Object.entries(modelCounts).forEach(([model, count]) => {
    if (count > maxCount) {
      maxCount = count;
      mostUsedModel = model;
    }
  });

  return new Response(
    JSON.stringify({
      logs: logsList,
      stats: {
        totalTokensMonth,
        totalCostMonth: Number(totalCostMonth.toFixed(4)),
        mostUsedModel,
        totalRequestsToday,
        monthlyCap,
      },
      providerCosts,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
