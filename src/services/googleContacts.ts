import { workspaceApiFetch } from './googleWorkspaceAuth';

export interface GoogleContactItem {
  resourceName: string;
  etag?: string;
  displayName: string;
  givenName: string;
  familyName: string;
  email: string;
  phone: string;
  organization: string;
  jobTitle: string;
  notes: string;
  source: 'connections' | 'other';
}

interface RawPerson {
  resourceName?: string;
  etag?: string;
  names?: Array<{ displayName?: string; givenName?: string; familyName?: string }>;
  emailAddresses?: Array<{ value?: string }>;
  phoneNumbers?: Array<{ value?: string }>;
  organizations?: Array<{ name?: string; title?: string }>;
  biographies?: Array<{ value?: string }>;
}

function normalizePerson(raw: RawPerson, source: 'connections' | 'other'): GoogleContactItem {
  const nameEntry = raw.names?.[0];
  const email = raw.emailAddresses?.[0]?.value || '';
  const phone = raw.phoneNumbers?.[0]?.value || '';
  const org = raw.organizations?.[0];
  const displayName =
    nameEntry?.displayName ||
    [nameEntry?.givenName, nameEntry?.familyName].filter(Boolean).join(' ') ||
    email ||
    phone ||
    'Unnamed Contact';

  return {
    resourceName: raw.resourceName || '',
    etag: raw.etag,
    displayName,
    givenName: nameEntry?.givenName || '',
    familyName: nameEntry?.familyName || '',
    email,
    phone,
    organization: org?.name || '',
    jobTitle: org?.title || '',
    notes: raw.biographies?.[0]?.value || '',
    source,
  };
}

export async function fetchGoogleContacts(): Promise<GoogleContactItem[]> {
  const data = await workspaceApiFetch<{ connections?: RawPerson[] }>(
    'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers,organizations,biographies&pageSize=200&sortOrder=FIRST_NAME_ASCENDING'
  );
  return (data.connections || []).map((p) => normalizePerson(p, 'connections'));
}

export async function fetchOtherContacts(): Promise<GoogleContactItem[]> {
  const data = await workspaceApiFetch<{ otherContacts?: RawPerson[] }>(
    'https://people.googleapis.com/v1/otherContacts?readMask=names,emailAddresses,phoneNumbers&pageSize=100'
  );
  return (data.otherContacts || []).map((p) => normalizePerson(p, 'other'));
}

export async function searchGoogleContacts(queryText: string): Promise<GoogleContactItem[]> {
  const q = queryText.trim();
  if (!q) return [];
  const encoded = encodeURIComponent(q);
  const data = await workspaceApiFetch<{ results?: Array<{ person?: RawPerson }> }>(
    `https://people.googleapis.com/v1/people:searchContacts?query=${encoded}&readMask=names,emailAddresses,phoneNumbers,organizations&pageSize=30`
  );
  return (data.results || [])
    .map((r) => r.person)
    .filter((p): p is RawPerson => Boolean(p))
    .map((p) => normalizePerson(p, 'connections'));
}

export interface CreateGoogleContactInput {
  givenName: string;
  familyName?: string;
  email?: string;
  phone?: string;
  organization?: string;
  jobTitle?: string;
  notes?: string;
}

export async function createGoogleContact(
  input: CreateGoogleContactInput
): Promise<GoogleContactItem> {
  const body: Record<string, unknown> = {
    names: [
      {
        givenName: input.givenName.trim(),
        familyName: input.familyName?.trim() || '',
      },
    ],
  };
  if (input.email?.trim()) {
    body.emailAddresses = [{ value: input.email.trim() }];
  }
  if (input.phone?.trim()) {
    body.phoneNumbers = [{ value: input.phone.trim() }];
  }
  if (input.organization?.trim() || input.jobTitle?.trim()) {
    body.organizations = [
      {
        name: input.organization?.trim() || '',
        title: input.jobTitle?.trim() || '',
      },
    ];
  }
  if (input.notes?.trim()) {
    body.biographies = [{ value: input.notes.trim(), contentType: 'TEXT_PLAIN' }];
  }

  const created = await workspaceApiFetch<RawPerson>(
    'https://people.googleapis.com/v1/people:createContact',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );
  return normalizePerson(created, 'connections');
}

export async function deleteGoogleContact(resourceName: string): Promise<void> {
  if (!resourceName.startsWith('people/')) {
    throw new Error('Invalid contact resource name.');
  }
  await workspaceApiFetch(
    `https://people.googleapis.com/v1/${resourceName}:deleteContact`,
    { method: 'DELETE' }
  );
}
