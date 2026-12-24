import { createContext, type ReactNode, useContext } from "react";

const AdminGatewayContext = createContext(false);

/**
 * Mounted once in `_app` with the server's decision (`readAdminLocale`): true
 * only for a request that carried the gateway's valid secret. It chooses the
 * shell and nothing else; access is decided in the middleware and the API.
 */
export function AdminGatewayProvider({
  viaGateway,
  children,
}: {
  viaGateway: boolean;
  children: ReactNode;
}) {
  return (
    <AdminGatewayContext.Provider value={viaGateway}>
      {children}
    </AdminGatewayContext.Provider>
  );
}

export function useAdminViaGateway(): boolean {
  return useContext(AdminGatewayContext);
}
