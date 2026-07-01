import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ImageUp,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  Store,
  TerminalSquare,
  UserRound
} from 'lucide-react';
import {
  checkCustomLink,
  createInventoryConfig,
  createOutlet,
  createOutletAdmin,
  createTerminalMapping,
  fetchOutletAdminByEmail,
  fetchInvConfigByOutletId,
  fetchOutletsByAdminId,
  fetchSystemAdminDetails,
  fetchTerminalByOutletId,
  getId,
  uploadOutletImage
} from './lib/api';
import {
  isValidCustomLink,
  isValidEmail,
  isValidGst,
  isValidPan,
  isValidPhone,
  isValidTan,
  isValidTerminalMappingId
} from './lib/validators';
import { useSetupStore } from './store/useSetupStore';

const defaultOutlet = {
  name: 'Chankya-4',
  registerName: 'AVK BEER CARTEL LLP',
  customLink: 'chan',
  outletImageUrl: 'https://t-static.blr1.digitaloceanspaces.com/The%20Beer%20Cartel.jpg',
  status: true,
  billingStartTime: 60,
  billingEndTime: 60,
  address:
    'Neknampur City/Town/Village: Hyderabad District: Rangareddy State: Telangana PIN Code: 500089',
  phone: '8019176994',
  email: 'thebeercartel@gmail.com',
  gstNumber: '36ACDFA0808P1ZB',
  panNumber: 'ABCDE1234F',
  tanNumber: 'HYDA12345B',
  fssaiNumber: ''
};

const Field = ({ label, error, children }) => (
  <label className="space-y-1.5">
    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
    {children}
    {error ? <p className="text-xs font-medium text-red-600">{error}</p> : null}
  </label>
);

const TextInput = (props) => (
  <input
    {...props}
    className="h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-100 disabled:bg-slate-100"
  />
);

const SelectInput = (props) => (
  <select
    {...props}
    className="h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-100"
  />
);

const Button = ({ children, className = '', variant = 'primary', ...props }) => {
  const styles =
    variant === 'secondary'
      ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
      : 'bg-slate-950 text-white hover:bg-slate-800';
  return (
    <button
      {...props}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-55 ${styles} ${className}`}
    >
      {children}
    </button>
  );
};

const Notice = ({ type = 'info', children }) => {
  const tone =
    type === 'error'
      ? 'border-red-200 bg-red-50 text-red-700'
      : type === 'success'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
        : 'border-sky-200 bg-sky-50 text-sky-700';
  return <div className={`rounded-md border px-3 py-2 text-sm ${tone}`}>{children}</div>;
};

const BlockTitle = ({ title, description }) => (
  <div className="mb-4">
    <h3 className="text-sm font-semibold text-slate-950">{title}</h3>
    {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
  </div>
);

const StepHeader = ({ icon, tone = 'bg-slate-100 text-slate-700', title, description }) => (
  <div className="flex items-start gap-3">
    <div className={`rounded-md p-2 ${tone}`}>{icon}</div>
    <div>
      <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
      <p className="text-sm text-slate-500">{description}</p>
    </div>
  </div>
);

const Panel = ({ title, description, actions, children, className = '' }) => (
  <div className={`rounded-lg border border-slate-200 bg-white p-5 shadow-soft ${className}`}>
    <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
      <BlockTitle title={title} description={description} />
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
    {children}
  </div>
);

const ResponsePreview = ({ value }) => {
  if (!value) return null;
  return (
    <pre className="mt-3 max-h-56 overflow-auto rounded-md border border-slate-200 bg-slate-950 p-3 text-xs leading-relaxed text-slate-100">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
};

const getValidationErrors = (outlet) => {
  const errors = {};
  if (!outlet.name.trim()) errors.name = 'Name is required.';
  if (!outlet.registerName.trim()) errors.registerName = 'Register name is required.';
  if (!isValidCustomLink(outlet.customLink)) errors.customLink = 'Use letters, numbers, or hyphen only.';
  if (!outlet.address.trim()) errors.address = 'Address is required.';
  if (!isValidPhone(outlet.phone)) errors.phone = 'Enter a 10 digit phone number.';
  if (outlet.email && !isValidEmail(outlet.email)) errors.email = 'Enter a valid email.';
  if (!isValidGst(outlet.gstNumber)) errors.gstNumber = 'Enter a valid GST number.';
  if (!isValidPan(outlet.panNumber)) errors.panNumber = 'Enter a valid PAN number.';
  if (!isValidTan(outlet.tanNumber)) errors.tanNumber = 'Enter a valid TAN number.';
  return errors;
};

function AdminStep() {
  const queryClient = useQueryClient();
  const outletAdmin = useSetupStore((state) => state.outletAdmin);
  const setOutletAdmin = useSetupStore((state) => state.setOutletAdmin);
  const [form, setForm] = useState({ email: 'test9@gmail.com', password: '1234' });
  const [existingEmail, setExistingEmail] = useState('test9@gmail.com');
  const [error, setError] = useState('');
  const [fetchError, setFetchError] = useState('');

  const mutation = useMutation({
    mutationFn: createOutletAdmin,
    onSuccess: (admin) => {
      setOutletAdmin(admin);
      queryClient.removeQueries({ queryKey: ['outlets'] });
      queryClient.removeQueries({ queryKey: ['terminal'] });
      queryClient.removeQueries({ queryKey: ['inv-config'] });
      queryClient.removeQueries({ queryKey: ['system-admin'] });
      queryClient.invalidateQueries({ queryKey: ['outlets', admin.id] });
      setError('');
    },
    onError: (err) => setError(err.message)
  });

  const fetchMutation = useMutation({
    mutationFn: () => fetchOutletAdminByEmail(existingEmail),
    onSuccess: (admin) => {
      if (!admin?.id) {
        setFetchError('No outlet admin found for this email.');
        return;
      }
      setOutletAdmin(admin);
      queryClient.removeQueries({ queryKey: ['outlets'] });
      queryClient.removeQueries({ queryKey: ['terminal'] });
      queryClient.removeQueries({ queryKey: ['inv-config'] });
      queryClient.removeQueries({ queryKey: ['system-admin'] });
      queryClient.invalidateQueries({ queryKey: ['outlets', admin.id] });
      setFetchError('');
      setError('');
    },
    onError: (err) => setFetchError(err.message)
  });

  const disabled = !isValidEmail(form.email) || !form.password;
  const fetchDisabled = !isValidEmail(existingEmail) || fetchMutation.isPending;

  return (
    <section className="space-y-4">
      <StepHeader
        icon={<UserRound size={20} />}
        tone="bg-teal-100 text-teal-700"
        title="Step 1: Outlet Admin"
        description="Create admin first; the saved id powers every later request."
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]">
        <Panel title="Create Admin" description="Create a new outlet admin with email and password.">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Admin email" error={form.email && !isValidEmail(form.email) ? 'Enter a valid email.' : ''}>
              <TextInput
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              />
            </Field>
            <Field label="Password">
              <TextInput
                type="password"
                value={form.password}
                onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              />
            </Field>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button disabled={disabled || mutation.isPending} onClick={() => mutation.mutate(form)}>
              <Plus size={17} />
              Save admin
            </Button>
          </div>
          {error ? <div className="mt-4"><Notice type="error">{error}</Notice></div> : null}
        </Panel>

        <Panel
          title="Fetch Existing Admin"
          description="Enter an existing admin email and save it for the next steps."
          actions={
            <Button variant="secondary" disabled={fetchDisabled} onClick={() => fetchMutation.mutate()}>
              <RefreshCw size={16} />
              Fetch
            </Button>
          }
        >
          <Field
            label="Existing admin email"
            error={existingEmail && !isValidEmail(existingEmail) ? 'Enter a valid email.' : ''}
          >
            <TextInput
              value={existingEmail}
              onChange={(event) => setExistingEmail(event.target.value)}
            />
          </Field>
          <div className="mt-4">
          {outletAdmin?.id ? (
            <Notice type="success">Outlet admin id: {outletAdmin.id}</Notice>
          ) : (
            <Notice>No outlet admin saved yet.</Notice>
          )}
          </div>
          {fetchError ? <div className="mt-3"><Notice type="error">{fetchError}</Notice></div> : null}
          <ResponsePreview value={outletAdmin?.id ? { id: outletAdmin.id, email: outletAdmin.email } : null} />
        </Panel>
      </div>
    </section>
  );
}

function OutletStep() {
  const queryClient = useQueryClient();
  const outletAdmin = useSetupStore((state) => state.outletAdmin);
  const selectedOutlet = useSetupStore((state) => state.selectedOutlet);
  const setSelectedOutlet = useSetupStore((state) => state.setSelectedOutlet);
  const [outlet, setOutlet] = useState(defaultOutlet);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');

  const outletsQuery = useQuery({
    queryKey: ['outlets', outletAdmin?.id],
    queryFn: () => fetchOutletsByAdminId(outletAdmin?.id),
    enabled: Boolean(outletAdmin?.id)
  });

  const uploadMutation = useMutation({
    mutationFn: uploadOutletImage,
    onSuccess: (url) => {
      if (!url) {
        setMessage('Image upload did not return a URL.');
        return;
      }
      setOutlet((current) => ({ ...current, outletImageUrl: url }));
      setMessage('Image uploaded successfully.');
    },
    onError: (error) => setMessage(error.message)
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const validation = getValidationErrors(outlet);
      setErrors(validation);
      if (Object.keys(validation).length) {
        throw new Error('Please fix the highlighted outlet fields.');
      }
      const existing = await checkCustomLink(outlet.customLink);
      if (existing) {
        throw new Error('Custom link already exists. Choose a different value.');
      }
      return createOutlet({
        ...outlet,
        outletAdminId: outletAdmin.id,
        billingStartTime: Number(outlet.billingStartTime || 60),
        billingEndTime: Number(outlet.billingEndTime || 60)
      });
    },
    onSuccess: (created) => {
      setSelectedOutlet(created);
      queryClient.invalidateQueries({ queryKey: ['outlets', outletAdmin?.id] });
      queryClient.removeQueries({ queryKey: ['terminal'] });
      queryClient.removeQueries({ queryKey: ['inv-config'] });
      queryClient.removeQueries({ queryKey: ['system-admin'] });
      setMessage('Outlet created successfully.');
    },
    onError: (error) => setMessage(error.message)
  });

  const updateOutlet = (key, value) => setOutlet((current) => ({ ...current, [key]: value }));

  return (
    <section className="space-y-4">
      <StepHeader
        icon={<Store size={20} />}
        tone="bg-amber-100 text-amber-700"
        title="Step 2: Outlet"
        description="Create an outlet, then fetch and select it for terminal and inventory setup."
      />

      {!outletAdmin?.id ? <Notice>Create or fetch an outlet admin first.</Notice> : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(360px,0.55fr)]">
        <Panel title="Create Outlet" description="Create a new outlet for the saved admin.">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Name" error={errors.name}>
              <TextInput value={outlet.name} onChange={(event) => updateOutlet('name', event.target.value)} />
            </Field>
            <Field label="Register name" error={errors.registerName}>
              <TextInput
                value={outlet.registerName}
                onChange={(event) => updateOutlet('registerName', event.target.value)}
              />
            </Field>
            <Field label="Custom link" error={errors.customLink}>
              <TextInput value={outlet.customLink} onChange={(event) => updateOutlet('customLink', event.target.value)} />
            </Field>
            <Field label="Phone" error={errors.phone}>
              <TextInput value={outlet.phone} onChange={(event) => updateOutlet('phone', event.target.value)} />
            </Field>
            <Field label="Email" error={errors.email}>
              <TextInput value={outlet.email} onChange={(event) => updateOutlet('email', event.target.value)} />
            </Field>
            <Field label="GST number" error={errors.gstNumber}>
              <TextInput value={outlet.gstNumber} onChange={(event) => updateOutlet('gstNumber', event.target.value.toUpperCase())} />
            </Field>
            <Field label="PAN number" error={errors.panNumber}>
              <TextInput value={outlet.panNumber} onChange={(event) => updateOutlet('panNumber', event.target.value.toUpperCase())} />
            </Field>
            <Field label="TAN number" error={errors.tanNumber}>
              <TextInput value={outlet.tanNumber} onChange={(event) => updateOutlet('tanNumber', event.target.value.toUpperCase())} />
            </Field>
            <Field label="Billing start time">
              <TextInput
                type="number"
                min="0"
                value={outlet.billingStartTime}
                onChange={(event) => updateOutlet('billingStartTime', event.target.value)}
              />
            </Field>
            <Field label="Billing end time">
              <TextInput
                type="number"
                min="0"
                value={outlet.billingEndTime}
                onChange={(event) => updateOutlet('billingEndTime', event.target.value)}
              />
            </Field>
            <Field label="FSSAI number">
              <TextInput value={outlet.fssaiNumber} onChange={(event) => updateOutlet('fssaiNumber', event.target.value)} />
            </Field>
            <Field label="Status">
              <SelectInput value={String(outlet.status)} onChange={(event) => updateOutlet('status', event.target.value === 'true')}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </SelectInput>
            </Field>
          </div>

          <div className="mt-4 grid gap-4">
            <Field label="Address" error={errors.address}>
              <textarea
                value={outlet.address}
                onChange={(event) => updateOutlet('address', event.target.value)}
                className="min-h-24 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-100"
              />
            </Field>
            <Field label="Outlet image URL">
              <div className="flex flex-col gap-3 md:flex-row">
                <TextInput
                  value={outlet.outletImageUrl}
                  onChange={(event) => updateOutlet('outletImageUrl', event.target.value)}
                />
                <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  <ImageUp size={17} />
                  {uploadMutation.isPending ? 'Uploading' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) uploadMutation.mutate(file);
                    }}
                  />
                </label>
              </div>
            </Field>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button disabled={!outletAdmin?.id || createMutation.isPending} onClick={() => createMutation.mutate()}>
              <Plus size={17} />
              Create outlet
            </Button>
          </div>
          {message ? <div className="mt-4"><Notice type={message.includes('success') ? 'success' : 'error'}>{message}</Notice></div> : null}
        </Panel>

        <Panel
          title="Fetch / Select Outlet"
          description="Fetched outlets for the saved admin."
          actions={
            <Button
              variant="secondary"
              disabled={!outletAdmin?.id || outletsQuery.isFetching}
              onClick={() => outletsQuery.refetch()}
            >
              <RefreshCw size={16} />
              Fetch
            </Button>
          }
        >
          {selectedOutlet ? <div className="mb-4"><Notice type="success">Selected outlet id: {getId(selectedOutlet)}</Notice></div> : null}
          <div className="grid gap-3">
            {(outletsQuery.data || []).map((item) => {
              const id = getId(item);
              return (
                <button
                  key={id}
                  onClick={() => {
                    setSelectedOutlet(item);
                    queryClient.removeQueries({ queryKey: ['terminal'] });
                    queryClient.removeQueries({ queryKey: ['inv-config'] });
                    queryClient.removeQueries({ queryKey: ['system-admin'] });
                  }}
                  className={`rounded-lg border p-4 text-left transition hover:border-teal-400 ${
                    getId(selectedOutlet) === id ? 'border-teal-500 bg-teal-50' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-950">{item.name || 'Outlet'}</p>
                      <p className="mt-1 break-all text-xs text-slate-500">{id}</p>
                    </div>
                    <CheckCircle2 size={18} className={getId(selectedOutlet) === id ? 'shrink-0 text-teal-600' : 'shrink-0 text-slate-300'} />
                  </div>
                </button>
              );
            })}
          </div>
          {outletAdmin?.id && !outletsQuery.isFetching && !(outletsQuery.data || []).length ? (
            <div className="mt-3"><Notice>No outlets fetched for this admin.</Notice></div>
          ) : null}
          {(outletsQuery.data || []).length ? <ResponsePreview value={outletsQuery.data} /> : null}
        </Panel>
      </div>
    </section>
  );
}

function TerminalStep() {
  const queryClient = useQueryClient();
  const selectedOutlet = useSetupStore((state) => state.selectedOutlet);
  const setTerminalMapping = useSetupStore((state) => state.setTerminalMapping);
  const [terminalForm, setTerminalForm] = useState({
    terminalMappingId: 'uniquedomainname',
    terminalInfo: '',
    terminalIp: '',
    terminalName: ''
  });
  const [message, setMessage] = useState('');
  const outletId = getId(selectedOutlet);

  const terminalQuery = useQuery({
    queryKey: ['terminal', outletId],
    queryFn: () => fetchTerminalByOutletId(outletId),
    enabled: Boolean(outletId)
  });

  const mutation = useMutation({
    mutationFn: () => createTerminalMapping({ outletId, ...terminalForm }),
    onSuccess: (created) => {
      setTerminalMapping(created);
      queryClient.invalidateQueries({ queryKey: ['terminal', outletId] });
      setMessage('Terminal mapping created.');
    },
    onError: (error) => setMessage(error.message)
  });

  const existingTerminal = terminalQuery.data;
  const terminalMappingId = terminalForm.terminalMappingId;
  const isTerminalFormValid = isValidTerminalMappingId(terminalMappingId);
  const updateTerminalForm = (key, value) =>
    setTerminalForm((current) => ({ ...current, [key]: value }));

  return (
    <section className="space-y-4">
      <StepHeader
        icon={<TerminalSquare size={20} />}
        tone="bg-indigo-100 text-indigo-700"
        title="Step 3: Terminal Mapping"
        description="Create one mapping id for the selected outlet."
      />

      {!outletId ? <Notice>Select an outlet card first.</Notice> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Create Mapping" description="Create one terminal mapping id for the selected outlet.">
          <div className="grid gap-4">
            <Field
              label="Terminal mapping id"
              error={
                terminalMappingId && !isValidTerminalMappingId(terminalMappingId)
                  ? 'Use letters, numbers, underscore, or hyphen only.'
                  : ''
              }
            >
              <TextInput
                value={terminalForm.terminalMappingId}
                onChange={(event) => updateTerminalForm('terminalMappingId', event.target.value)}
              />
            </Field>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              disabled={!outletId || Boolean(existingTerminal) || !isTerminalFormValid || mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              <Plus size={17} />
              Add mapping
            </Button>
          </div>
          {message ? <div className="mt-4"><Notice type={message.includes('created') ? 'success' : 'error'}>{message}</Notice></div> : null}
        </Panel>

        <Panel
          title="Fetch / Result"
          description="Fetched terminal mapping for the selected outlet."
          actions={
            <Button variant="secondary" disabled={!outletId || terminalQuery.isFetching} onClick={() => terminalQuery.refetch()}>
              <RefreshCw size={16} />
              Fetch
            </Button>
          }
        >
          {existingTerminal ? (
            <Notice type="success">Terminal exists: {existingTerminal.terminalMappingId || getId(existingTerminal)}</Notice>
          ) : outletId ? (
            <Notice>No terminal mapping fetched for this outlet.</Notice>
          ) : (
            <Notice>Select an outlet to fetch terminal mapping.</Notice>
          )}
          <ResponsePreview value={existingTerminal} />
        </Panel>
      </div>
    </section>
  );
}

function InventoryStep() {
  const queryClient = useQueryClient();
  const outletAdmin = useSetupStore((state) => state.outletAdmin);
  const selectedOutlet = useSetupStore((state) => state.selectedOutlet);
  const setInvConfig = useSetupStore((state) => state.setInvConfig);
  const [form, setForm] = useState({
    inventoryMode: 'POS',
    structureType: 'OUTLET_STORE',
    indentCreation: 'CLOUD'
  });
  const [message, setMessage] = useState('');
  const outletId = getId(selectedOutlet);

  const invConfigQuery = useQuery({
    queryKey: ['inv-config', outletId],
    queryFn: () => fetchInvConfigByOutletId(outletId),
    enabled: Boolean(outletId)
  });

  const mutation = useMutation({
    mutationFn: () =>
      createInventoryConfig({
        ...form,
        outletAdminId: outletAdmin.id
      }),
    onSuccess: (created) => {
      setInvConfig(created);
      queryClient.invalidateQueries({ queryKey: ['inv-config', outletId] });
      setMessage('Inventory config saved.');
    },
    onError: (error) => setMessage(error.message)
  });

  const currentConfig = useMemo(() => invConfigQuery.data, [invConfigQuery.data]);

  return (
    <section className="space-y-4">
      <StepHeader
        icon={<Server size={20} />}
        tone="bg-rose-100 text-rose-700"
        title="Step 4: Inventory Setup"
        description="Create inventory config, then fetch the outlet-specific result."
      />

      {!outletId ? <Notice>Select an outlet before saving inventory config.</Notice> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Create Config" description="Create inventory configuration for the saved admin.">
          <div className="grid gap-4">
            <Field label="Inventory mode">
              <SelectInput value={form.inventoryMode} onChange={(event) => setForm((current) => ({ ...current, inventoryMode: event.target.value }))}>
                <option value="POS">POS</option>
              </SelectInput>
            </Field>
            <Field label="Structure type">
              <SelectInput value={form.structureType} onChange={(event) => setForm((current) => ({ ...current, structureType: event.target.value }))}>
                <option value="OUTLET_STORE">OUTLET_STORE</option>
                <option value="MAIN_STORE">MAIN_STORE</option>
              </SelectInput>
            </Field>
            <Field label="Indent creation">
              <SelectInput value={form.indentCreation} onChange={(event) => setForm((current) => ({ ...current, indentCreation: event.target.value }))}>
                <option value="CLOUD">CLOUD</option>
                <option value="LOCAL">LOCAL</option>
              </SelectInput>
            </Field>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button disabled={!outletAdmin?.id || !outletId || mutation.isPending} onClick={() => mutation.mutate()}>
              <Plus size={17} />
              Save config
            </Button>
          </div>
          {message ? <div className="mt-4"><Notice type={message.includes('saved') ? 'success' : 'error'}>{message}</Notice></div> : null}
        </Panel>

        <Panel
          title="Fetch / Result"
          description="Fetched inventory config for the selected outlet."
          actions={
            <Button variant="secondary" disabled={!outletId || invConfigQuery.isFetching} onClick={() => invConfigQuery.refetch()}>
              <RefreshCw size={16} />
              Fetch
            </Button>
          }
        >
          {currentConfig ? (
            <Notice type="success">Inventory config found for outlet.</Notice>
          ) : outletId ? (
            <Notice>No inventory config fetched for this outlet.</Notice>
          ) : (
            <Notice>Select an outlet to fetch inventory config.</Notice>
          )}
          <ResponsePreview value={currentConfig} />
        </Panel>
      </div>
    </section>
  );
}

function SystemAdminStep() {
  const selectedOutlet = useSetupStore((state) => state.selectedOutlet);
  const systemAdmin = useSetupStore((state) => state.systemAdmin);
  const setSystemAdmin = useSetupStore((state) => state.setSystemAdmin);
  const outletId = getId(selectedOutlet);

  const systemAdminQuery = useQuery({
    queryKey: ['system-admin', outletId],
    queryFn: () => fetchSystemAdminDetails(outletId),
    enabled: Boolean(outletId)
  });

  const currentSystemAdmin = systemAdminQuery.data || systemAdmin;

  React.useEffect(() => {
    if (systemAdminQuery.data) {
      setSystemAdmin(systemAdminQuery.data);
    }
  }, [setSystemAdmin, systemAdminQuery.data]);

  return (
    <section className="space-y-4">
      <StepHeader
        icon={<ShieldCheck size={20} />}
        tone="bg-cyan-100 text-cyan-700"
        title="Step 5: System Admin Details"
        description="Fetch staff by outlet, then fetch user details from the staff user id."
      />

      {!outletId ? <Notice>Select an outlet before fetching system admin details.</Notice> : null}

      <Panel
        title="Fetch / Result"
        description="GET /r/staff?outletId=... then GET /r/users/:userId"
        actions={
          <Button variant="secondary" disabled={!outletId || systemAdminQuery.isFetching} onClick={() => systemAdminQuery.refetch()}>
            <RefreshCw size={16} />
            Fetch
          </Button>
        }
      >
        {currentSystemAdmin ? (
          <Notice type="success">
            Name: {currentSystemAdmin.name || '-'} | Number: {currentSystemAdmin.phone || '-'}
          </Notice>
        ) : outletId ? (
          <Notice>No system admin details fetched for this outlet.</Notice>
        ) : (
          <Notice>Select an outlet to fetch system admin details.</Notice>
        )}
        <ResponsePreview value={currentSystemAdmin} />
      </Panel>
    </section>
  );
}

export default function App() {
  const clear = useSetupStore((state) => state.clear);
  const outletAdmin = useSetupStore((state) => state.outletAdmin);
  const selectedOutlet = useSetupStore((state) => state.selectedOutlet);

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-6 md:py-8">
        <header className="mb-8 flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-soft md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-950">Outlet & Inventory Creation</h1>
            <p className="mt-1 text-sm text-slate-500">
              Admin: {outletAdmin?.id || 'not set'} | Outlet: {getId(selectedOutlet) || 'not selected'}
            </p>
          </div>
          <Button variant="secondary" onClick={clear}>
            <RefreshCw size={17} />
            Clear
          </Button>
        </header>

        <div className="grid gap-8">
          <AdminStep />
          <OutletStep />
          <TerminalStep />
          <InventoryStep />
          <SystemAdminStep />
        </div>
      </div>
    </main>
  );
}
