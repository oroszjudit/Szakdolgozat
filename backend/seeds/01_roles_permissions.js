// fill in the roles and permissions; safe to run again: existing rows are updated, not duplicated
//
// a regular user needs no permission for their own data (sessions, cat,
// settings): every query is filtered by their own user_id; permissions are
// only for actions on OTHER users' data, i.e. the admin panel
const ROLES = [
  { role_name: "user", role_desc: "Regular user: own sessions, companion and settings" },
  { role_name: "admin", role_desc: "Administrator: can see and manage other users" },
];

const PERMISSIONS = [
  { permission_name: "admin.stats.read", permission_desc: "See aggregated system statistics" },
  { permission_name: "admin.users.read", permission_desc: "List users and see their totals" },
  { permission_name: "admin.users.manage", permission_desc: "Change roles, suspend and delete users" },
  { permission_name: "admin.audit.read", permission_desc: "Read the admin action log" },
];

const ROLE_PERMISSIONS = {
  user: [],
  admin: PERMISSIONS.map((p) => p.permission_name),
};

exports.seed = async function (knex) {
  // insert, or update the description if the row already exists
  await knex("role").insert(ROLES).onConflict("role_name").merge(["role_desc"]);
  await knex("permission").insert(PERMISSIONS).onConflict("permission_name").merge(["permission_desc"]);

  const roles = await knex("role").select("role_id", "role_name");
  const permissions = await knex("permission").select("permission_id", "permission_name");

  // connect each role to its permissions by id
  const rows = [];
  for (const role of roles) {
    for (const name of ROLE_PERMISSIONS[role.role_name] || []) {
      const permission = permissions.find((p) => p.permission_name === name);
      if (permission) rows.push({ role_id: role.role_id, permission_id: permission.permission_id });
    }
  }
  if (rows.length) await knex("role_permission").insert(rows).onConflict(["role_id", "permission_id"]).ignore();
};
