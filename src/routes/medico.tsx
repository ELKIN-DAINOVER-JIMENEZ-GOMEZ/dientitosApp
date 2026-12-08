import { createFileRoute, Outlet } from "@tanstack/react-router";
import { RoleLayout } from "@/components/dientitos/Shell";

export const Route = createFileRoute("/medico")({
  component: () => (
    <RoleLayout rol="medico">
      <Outlet />
    </RoleLayout>
  ),
});
