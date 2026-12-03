export interface DeployTriggerResult {
  ok: boolean;
  message: string;
}

interface DeployConfig {
  token: string;
  repo: string;
  workflow: string;
  ref: "main";
}

const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const PRODUCTION_REF = "main";

export function readDeployConfig(env: Record<string, string | undefined> = process.env): DeployConfig | null {
  const token = env.GITHUB_DEPLOY_TOKEN?.trim();
  const repo = env.GITHUB_DEPLOY_REPO?.trim();
  if (!token || !repo) return null;
  if (!REPO_PATTERN.test(repo)) return null;
  const ref = env.GITHUB_DEPLOY_REF?.trim() || PRODUCTION_REF;
  if (ref !== PRODUCTION_REF) return null;
  return {
    token,
    repo,
    workflow: env.GITHUB_DEPLOY_WORKFLOW?.trim() || "deploy-static.yml",
    ref: PRODUCTION_REF,
  };
}

/**
 * 触发 GitHub Actions 的 workflow_dispatch，将 Supabase 中的最新公开内容重新静态构建并部署到 Cloudflare Workers Static Assets。
 * 生产发布工作流仅允许在 main 分支执行，因此这里也显式拒绝非 main 的 ref 配置。
 */
export async function triggerStaticDeploy(
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<DeployTriggerResult> {
  const configuredRef = env.GITHUB_DEPLOY_REF?.trim();
  if (configuredRef && configuredRef !== PRODUCTION_REF) {
    return {
      ok: false,
      message: `生产静态发布仅允许触发 ${PRODUCTION_REF} 分支，当前 GITHUB_DEPLOY_REF 为 "${configuredRef}"。`,
    };
  }

  const config = readDeployConfig(env);
  if (!config) {
    return {
      ok: false,
      message: "未配置发布凭据。请在 .env.local 中设置 GITHUB_DEPLOY_TOKEN 和 GITHUB_DEPLOY_REPO（格式 owner/repo）。",
    };
  }

  const endpoint = `https://api.github.com/repos/${config.repo}/actions/workflows/${encodeURIComponent(config.workflow)}/dispatches`;

  try {
    const response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${config.token}`,
        "content-type": "application/json",
        "x-github-api-version": "2022-11-28",
      },
      body: JSON.stringify({ ref: config.ref }),
      signal: AbortSignal.timeout(15_000),
    });

    if (response.status === 204 || response.ok) {
      return {
        ok: true,
        message: `已触发 ${config.repo} 的静态发布任务（${config.workflow} @ ${config.ref}），通常 1～3 分钟内生效。`,
      };
    }

    const detail = await response.text().catch(() => "");
    return {
      ok: false,
      message: `触发发布失败（GitHub HTTP ${response.status}）${detail ? `：${detail.slice(0, 120)}` : ""}`,
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      message: `请求 GitHub Actions 接口失败：${reason}`,
    };
  }
}
