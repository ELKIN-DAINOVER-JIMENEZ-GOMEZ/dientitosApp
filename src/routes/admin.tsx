import { createFileRoute, Outlet } from "@tanstack/react-router";
import { RoleLayout } from "@/components/dientitos/Shell";

export const Route = createFileRoute("/admin")({
  component: () => (
    <RoleLayout rol="admin">
      <Outlet />
    </RoleLayout>
  ),
});
