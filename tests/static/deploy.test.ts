import { describe, expect, it, vi } from "vitest";

import { readDeployConfig, triggerStaticDeploy } from "@/modules/admin/deploy";

describe("admin static deploy trigger", () => {
  it("缺少凭据、仓库格式非法或配置非 main 分支时返回 null", () => {
    expect(readDeployConfig({})).toBeNull();
    expect(readDeployConfig({ GITHUB_DEPLOY_TOKEN: "tok", GITHUB_DEPLOY_REPO: "invalid-repo" })).toBeNull();
    expect(
      readDeployConfig({ GITHUB_DEPLOY_TOKEN: "tok", GITHUB_DEPLOY_REPO: "local-ai-club/website", GITHUB_DEPLOY_REF: "feat/x" }),
    ).toBeNull();
    expect(readDeployConfig({ GITHUB_DEPLOY_TOKEN: "tok", GITHUB_DEPLOY_REPO: "local-ai-club/website" })).toEqual({
      token: "tok",
      repo: "local-ai-club/website",
      workflow: "deploy-static.yml",
      ref: "main",
    });
  });

  it("拒绝触发非 main 分支的生产发布且不发出网络请求", async () => {
    const mockFetch = vi.fn();
    const result = await triggerStaticDeploy(
      {
        GITHUB_DEPLOY_TOKEN: "ghp_test",
        GITHUB_DEPLOY_REPO: "local-ai-club/website",
        GITHUB_DEPLOY_REF: "feat/experiment",
      },
      mockFetch as unknown as typeof fetch,
    );
    expect(result.ok).toBe(false);
    expect(result.message).toContain("main");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("未配置凭据时给出清晰错误提示", async () => {
    const result = await triggerStaticDeploy({});
    expect(result.ok).toBe(false);
    expect(result.message).toContain("GITHUB_DEPLOY_TOKEN");
  });

  it("成功触发 GitHub workflow_dispatch（HTTP 204）", async () => {
    const mockFetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    const result = await triggerStaticDeploy(
      {
        GITHUB_DEPLOY_TOKEN: "ghp_test",
        GITHUB_DEPLOY_REPO: "local-ai-club/website",
      },
      mockFetch as unknown as typeof fetch,
    );
    expect(result.ok).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0]!;
    expect(url).toBe("https://api.github.com/repos/local-ai-club/website/actions/workflows/deploy-static.yml/dispatches");
    expect((init as RequestInit).method).toBe("POST");
  });

  it("GitHub 返回 403 时透出错误信息", async () => {
    const mockFetch = vi.fn().mockResolvedValue(new Response("Resource not accessible", { status: 403 }));
    const result = await triggerStaticDeploy(
      {
        GITHUB_DEPLOY_TOKEN: "ghp_test",
        GITHUB_DEPLOY_REPO: "local-ai-club/website",
      },
      mockFetch as unknown as typeof fetch,
    );
    expect(result.ok).toBe(false);
    expect(result.message).toContain("403");
  });
});
