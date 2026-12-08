import { createFileRoute, Outlet } from "@tanstack/react-router";
import { RoleLayout } from "@/components/dientitos/Shell";

export const Route = createFileRoute("/paciente")({
  component: () => (
    <RoleLayout rol="paciente">
      <Outlet />
    </RoleLayout>
  ),
});
