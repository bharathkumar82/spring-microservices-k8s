// Thin client for the gateway's REST API. All calls are same-origin `/api/...`;
// nginx (in the cluster) or the Vite dev server strips `/api` and forwards to
// the gateway, which routes /organization, /department and /employee.

export interface Employee {
  id: string;
  name: string;
  age: number;
  position: string;
}

export interface Department {
  id: string;
  name: string;
  employees: Employee[];
}

export interface Organization {
  id: string;
  name: string;
  address: string;
  departments: Department[];
  employees: Employee[];
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    throw new Error(`${init?.method ?? "GET"} ${path} failed: HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

const post = <T>(path: string, body: unknown) =>
  request<T>(path, { method: "POST", body: JSON.stringify(body) });

export const api = {
  listOrganizations: () => request<Organization[]>("/organization/"),

  createOrganization: (name: string, address: string) =>
    post<Organization>("/organization/", { name, address }),

  // One call fans out organization -> department -> employee service.
  getOrganizationTree: (id: string) =>
    request<Organization>(`/organization/${id}/with-departments-and-employees`),

  createDepartment: (organizationId: string, name: string) =>
    post<Department>("/department/", { organizationId, name }),

  createEmployee: (e: {
    organizationId: string;
    departmentId: string;
    name: string;
    age: number;
    position: string;
  }) => post<Employee>("/employee/", e),
};
