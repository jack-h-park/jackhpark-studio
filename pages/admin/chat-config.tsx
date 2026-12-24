import type { GetServerSideProps } from "next";
import Head from "next/head";

import { ChatConfigPage as AdminChatConfigPage } from "@/components/admin/chat-config/ChatConfigPage";
import {
  type AdminLocaleProps,
  readAdminLocale,
} from "@/lib/admin/request-locale";
import {
  DEFAULT_LLM_MODEL_ID,
  IS_DEFAULT_MODEL_EXPLICIT,
} from "@/lib/core/llm-registry";
import { isLmStudioConfigured } from "@/lib/core/lmstudio";
import { isOllamaConfigured } from "@/lib/core/ollama";
import { getLocalLlmBackend } from "@/lib/local-llm";
import {
  getAdminChatConfig,
  getAdminChatConfigMetadata,
} from "@/lib/server/admin-chat-config";
import { buildPresetModelResolutions } from "@/lib/server/model-resolution";
import { adminTabTitle } from "@/lib/tab-title";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";
import {
  type AdminChatConfig,
  type AdminChatRuntimeMeta,
} from "@/types/chat-config";

export type PageProps = {
  adminConfig: AdminChatConfig;
  lastUpdatedAt: string | null;
  runtimeMeta: AdminChatRuntimeMeta;
} & AdminLocaleProps;

export default function ChatConfigPage({
  adminConfig,
  lastUpdatedAt,
  runtimeMeta,
}: PageProps) {
  const PAGE_NAME = useAdminCopy().chatConfig.page.name;
  const PAGE_TAB_TITLE = adminTabTitle(PAGE_NAME);
  return (
    <>
      <Head>
        <title>{PAGE_TAB_TITLE}</title>
      </Head>
      <AdminChatConfigPage
        adminConfig={adminConfig}
        lastUpdatedAt={lastUpdatedAt}
        runtimeMeta={runtimeMeta}
        pageTitle={PAGE_NAME}
      />
    </>
  );
}

export const getServerSideProps: GetServerSideProps<PageProps> = async (
  context,
) => {
  const { adminLocale, adminViaGateway } = readAdminLocale(context.req);
  const [adminConfig, metadata] = await Promise.all([
    getAdminChatConfig({ forceRefresh: true }),
    getAdminChatConfigMetadata({ forceRefresh: true }),
  ]);
  const runtimeMeta: AdminChatRuntimeMeta = {
    defaultLlmModelId:
      DEFAULT_LLM_MODEL_ID as AdminChatRuntimeMeta["defaultLlmModelId"],
    defaultLlmModelExplicit: IS_DEFAULT_MODEL_EXPLICIT,
    ollamaConfigured: isOllamaConfigured(),
    lmstudioConfigured: isLmStudioConfigured(),
    localLlmBackendEnv: getLocalLlmBackend(),
    presetResolutions: buildPresetModelResolutions(adminConfig),
  };
  return {
    props: {
      adminConfig,
      lastUpdatedAt: metadata.updatedAt,
      runtimeMeta,
      adminLocale,
      adminViaGateway,
    },
  };
};
