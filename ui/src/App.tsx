import { FormEvent, useCallback, useEffect, useState } from "react";
import { api, Department, Organization } from "./api";

export default function App() {
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tree, setTree] = useState<Organization | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Run an API action, surfacing any failure in the error banner.
  const run = useCallback(async (action: () => Promise<void>) => {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const loadOrgs = useCallback(
    () => run(async () => setOrgs(await api.listOrganizations())),
    [run],
  );

  const loadTree = useCallback(
    (id: string) =>
      run(async () => {
        setLoading(true);
        try {
          setTree(await api.getOrganizationTree(id));
        } finally {
          setLoading(false);
        }
      }),
    [run],
  );

  useEffect(() => {
    loadOrgs();
  }, [loadOrgs]);

  useEffect(() => {
    if (selectedId) loadTree(selectedId);
    else setTree(null);
  }, [selectedId, loadTree]);

  return (
    <div className="app">
      <header>
        <h1>Company Directory</h1>
        <span className="muted">organization → department → employee, via the API gateway</span>
      </header>

      {error && (
        <div className="error" role="alert">
          {error}
          <button onClick={() => setError(null)}>×</button>
        </div>
      )}

      <main>
        <section className="panel orgs">
          <h2>Organizations</h2>
          <ul>
            {orgs.map((o) => (
              <li key={o.id}>
                <button
                  className={o.id === selectedId ? "selected" : ""}
                  onClick={() => setSelectedId(o.id)}
                >
                  <strong>{o.name}</strong>
                  <span className="muted">{o.address}</span>
                </button>
              </li>
            ))}
            {orgs.length === 0 && <li className="muted">No organizations yet.</li>}
          </ul>
          <CreateOrganization
            onCreate={(name, address) =>
              run(async () => {
                const created = await api.createOrganization(name, address);
                await loadOrgs();
                setSelectedId(created.id);
              })
            }
          />
        </section>

        <section className="panel detail">
          {!tree && !loading && <p className="muted">Select an organization.</p>}
          {loading && <p className="muted">Loading…</p>}
          {tree && !loading && (
            <>
              <h2>{tree.name}</h2>
              <p className="muted">{tree.address}</p>

              <h3>Departments</h3>
              {tree.departments.length === 0 && <p className="muted">No departments yet.</p>}
              {tree.departments.map((d) => (
                <DepartmentCard
                  key={d.id}
                  department={d}
                  onAddEmployee={(name, age, position) =>
                    run(async () => {
                      await api.createEmployee({
                        organizationId: tree.id,
                        departmentId: d.id,
                        name,
                        age,
                        position,
                      });
                      await loadTree(tree.id);
                    })
                  }
                />
              ))}

              <CreateDepartment
                onCreate={(name) =>
                  run(async () => {
                    await api.createDepartment(tree.id, name);
                    await loadTree(tree.id);
                  })
                }
              />
            </>
          )}
        </section>
      </main>
    </div>
  );
}

function DepartmentCard(props: {
  department: Department;
  onAddEmployee: (name: string, age: number, position: string) => Promise<void>;
}) {
  const { department, onAddEmployee } = props;
  return (
    <div className="card">
      <h4>{department.name}</h4>
      {department.employees.length === 0 ? (
        <p className="muted">No employees yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Age</th>
              <th>Position</th>
            </tr>
          </thead>
          <tbody>
            {department.employees.map((e) => (
              <tr key={e.id}>
                <td>{e.name}</td>
                <td>{e.age}</td>
                <td>{e.position}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <CreateEmployee onCreate={onAddEmployee} />
    </div>
  );
}

function CreateOrganization(props: { onCreate: (name: string, address: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await props.onCreate(name.trim(), address.trim());
    setName("");
    setAddress("");
  };
  return (
    <form onSubmit={submit}>
      <h3>New organization</h3>
      <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
      <input
        placeholder="Address"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        required
      />
      <button type="submit">Create</button>
    </form>
  );
}

function CreateDepartment(props: { onCreate: (name: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await props.onCreate(name.trim());
    setName("");
  };
  return (
    <form onSubmit={submit} className="inline">
      <input
        placeholder="New department name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />
      <button type="submit">Add department</button>
    </form>
  );
}

function CreateEmployee(props: {
  onCreate: (name: string, age: number, position: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [position, setPosition] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await props.onCreate(name.trim(), Number(age), position.trim());
    setName("");
    setAge("");
    setPosition("");
  };
  return (
    <form onSubmit={submit} className="inline">
      <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
      <input
        placeholder="Age"
        type="number"
        min={16}
        max={100}
        value={age}
        onChange={(e) => setAge(e.target.value)}
        required
      />
      <input
        placeholder="Position"
        value={position}
        onChange={(e) => setPosition(e.target.value)}
        required
      />
      <button type="submit">Add employee</button>
    </form>
  );
}
