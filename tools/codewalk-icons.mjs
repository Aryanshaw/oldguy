// Rebuilds the provider folders of templates/codewalk/icons/ from the official icon sources, so every shipped icon can
// be traced and refreshed. Each provider has its own folder, and an icon is named "<folder>/<name>" ("aws/s3").
//   node tools/codewalk-icons.mjs --brand <simple-icons package> --aws <AWS Architecture-Service-Icons folder>
//        --gcp <Google Cloud icons folder> --azure <Azure_Public_Service_Icons/Icons folder>
// Sources (each a download from the vendor's own page):
//   brand/   simple-icons (npm "simple-icons", CC0-1.0): one-path logos, drawn in currentColor so the scene colours them
//   aws/     AWS Architecture Icons (aws.amazon.com/architecture/icons), for architecture diagrams, unmodified
//   gcp/     Google Cloud icons (cloud.google.com/icons), for architecture diagrams, unmodified
//   azure/   Azure architecture icons (learn.microsoft.com/azure/architecture/icons), Microsoft Terms of Use, unmodified
//   generic/ drawn for oldguy, kept as they are (this tool never writes them)
// Every file is cleaned for inline use without changing how it looks: no XML header, comments, <title>, <desc> or
// metadata; <style> classes become plain attributes; ids get the icon's own prefix (so two icons in one scene never
// share a gradient); and anything a scene may not hold is refused.
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'templates', 'codewalk', 'icons');
const BRAND = ['redis', 'postgresql', 'mysql', 'mongodb', 'sqlite', 'docker', 'kubernetes', 'nginx', 'apachekafka', 'rabbitmq',
  'elasticsearch', 'nodedotjs', 'python', 'go', 'deno', 'bun', 'typescript', 'react', 'nextdotjs', 'fastapi', 'django', 'flask',
  'rubyonrails', 'spring', 'graphql', 'prisma', 'supabase', 'firebase', 'vercel', 'netlify', 'cloudflare', 'digitalocean',
  'flydotio', 'railway', 'render', 'github', 'gitlab', 'stripe', 'auth0', 'clerk', 'okta', 'anthropic', 'huggingface',
  'mistralai', 'googlegemini', 'langchain', 'ollama', 'celery', 'temporal', 'apacheairflow', 'sentry', 'datadog', 'grafana',
  'prometheus', 'minio', 'clickhouse', 'snowflake', 'neo4j', 'apachecassandra', 'planetscale', 'upstash'];
// name in the template -> [category folder, file stem] in the AWS pack
const AWS = {
  ec2: ['Arch_Compute', 'Arch_Amazon-EC2'], lambda: ['Arch_Compute', 'Arch_AWS-Lambda'], fargate: ['Arch_Containers', 'Arch_AWS-Fargate'],
  ecs: ['Arch_Containers', 'Arch_Amazon-Elastic-Container-Service'], eks: ['Arch_Containers', 'Arch_Amazon-Elastic-Kubernetes-Service'],
  ecr: ['Arch_Containers', 'Arch_Amazon-Elastic-Container-Registry'], 'app-runner': ['Arch_Compute', 'Arch_AWS-App-Runner'],
  'elastic-beanstalk': ['Arch_Compute', 'Arch_AWS-Elastic-Beanstalk'], batch: ['Arch_Compute', 'Arch_AWS-Batch'],
  s3: ['Arch_Storage', 'Arch_Amazon-Simple-Storage-Service'], efs: ['Arch_Storage', 'Arch_Amazon-EFS'], ebs: ['Arch_Storage', 'Arch_Amazon-Elastic-Block-Store'],
  rds: ['Arch_Databases', 'Arch_Amazon-RDS'], aurora: ['Arch_Databases', 'Arch_Amazon-Aurora'], dynamodb: ['Arch_Databases', 'Arch_Amazon-DynamoDB'],
  elasticache: ['Arch_Databases', 'Arch_Amazon-ElastiCache'], redshift: ['Arch_Analytics', 'Arch_Amazon-Redshift'],
  opensearch: ['Arch_Analytics', 'Arch_Amazon-OpenSearch-Service'], athena: ['Arch_Analytics', 'Arch_Amazon-Athena'], glue: ['Arch_Analytics', 'Arch_AWS-Glue'],
  kinesis: ['Arch_Analytics', 'Arch_Amazon-Kinesis-Data-Streams'], sqs: ['Arch_Application-Integration', 'Arch_Amazon-Simple-Queue-Service'],
  sns: ['Arch_Application-Integration', 'Arch_Amazon-Simple-Notification-Service'], eventbridge: ['Arch_Application-Integration', 'Arch_Amazon-EventBridge'],
  'step-functions': ['Arch_Application-Integration', 'Arch_AWS-Step-Functions'], mq: ['Arch_Application-Integration', 'Arch_Amazon-MQ'],
  appsync: ['Arch_Application-Integration', 'Arch_AWS-AppSync'], 'api-gateway': ['Arch_Networking-Content-Delivery', 'Arch_Amazon-API-Gateway'],
  cloudfront: ['Arch_Networking-Content-Delivery', 'Arch_Amazon-CloudFront'], elb: ['Arch_Networking-Content-Delivery', 'Arch_Elastic-Load-Balancing'],
  route53: ['Arch_Networking-Content-Delivery', 'Arch_Amazon-Route-53'], cognito: ['Arch_Security-Identity', 'Arch_Amazon-Cognito'],
  iam: ['Arch_Security-Identity', 'Arch_AWS-Identity-and-Access-Management'], 'secrets-manager': ['Arch_Security-Identity', 'Arch_AWS-Secrets-Manager'],
  cloudwatch: ['Arch_Management-Tools', 'Arch_Amazon-CloudWatch'], cloudformation: ['Arch_Management-Tools', 'Arch_AWS-CloudFormation'],
  bedrock: ['Arch_Artificial-Intelligence', 'Arch_Amazon-Bedrock'], ses: ['Arch_Business-Applications', 'Arch_Amazon-Simple-Email-Service'],
  amplify: ['Arch_Front-End-Web-Mobile', 'Arch_AWS-Amplify'],
};
// name in the template -> file stem in the Google Cloud pack
const GCP = {
  'cloud-run': 'cloud_run', 'cloud-functions': 'cloud_functions', 'app-engine': 'app_engine', 'compute-engine': 'compute_engine',
  gke: 'google_kubernetes_engine', 'cloud-storage': 'cloud_storage', filestore: 'filestore', 'persistent-disk': 'persistent_disk',
  'cloud-sql': 'cloud_sql', spanner: 'cloud_spanner', firestore: 'firestore', bigtable: 'bigtable', memorystore: 'memorystore',
  bigquery: 'bigquery', dataflow: 'dataflow', pubsub: 'pubsub', 'cloud-tasks': 'cloud_tasks', 'cloud-scheduler': 'cloud_scheduler',
  eventarc: 'eventarc', workflows: 'workflows', 'api-gateway': 'cloud_api_gateway', 'load-balancing': 'cloud_load_balancing',
  'cloud-cdn': 'cloud_cdn', 'cloud-dns': 'cloud_dns', 'secret-manager': 'secret_manager', kms: 'key_management_service',
  iam: 'identity_and_access_management', 'identity-platform': 'identity_platform', logging: 'cloud_logging',
  monitoring: 'cloud_monitoring', 'artifact-registry': 'artifact_registry', 'cloud-build': 'cloud_build', 'vertex-ai': 'vertexai',
};
// name in the template -> service name in the Azure pack (its files are "<number>-icon-service-<name>.svg")
const AZURE = {
  'app-service': 'App-Services', functions: 'Function-Apps', 'container-apps': 'Container-Apps-Environments',
  'container-instances': 'Container-Instances', aks: 'Kubernetes-Services', vm: 'Virtual-Machine',
  'container-registry': 'Container-Registries', storage: 'Storage-Accounts', blob: 'Blob-Block', files: 'Azure-Fileshares',
  'sql-database': 'SQL-Database', postgresql: 'Azure-Database-PostgreSQL-Server', mysql: 'Azure-Database-MySQL-Server',
  'cosmos-db': 'Azure-Cosmos-DB', 'cache-redis': 'Cache-Redis', 'service-bus': 'Azure-Service-Bus', 'event-hubs': 'Event-Hubs',
  'event-grid': 'Event-Grid-Topics', 'logic-apps': 'Logic-Apps', 'api-management': 'API-Management-Services',
  'front-door': 'Front-Door-and-CDN-Profiles', 'application-gateway': 'Application-Gateways', 'load-balancer': 'Load-Balancers',
  'dns-zones': 'DNS-Zones', 'key-vault': 'Key-Vaults', monitor: 'Monitor', 'application-insights': 'Application-Insights',
  'log-analytics': 'Log-Analytics-Workspaces', 'static-web-apps': 'Static-Apps', openai: 'Azure-OpenAI',
  'cognitive-search': 'Cognitive-Search', 'data-factory': 'Data-Factories',
};
const UNSAFE = /<\s*\/?\s*(script|style|use|image|img|foreignobject|a)\b|\s(on[a-z]+|href|xlink:href|src)\s*=/i;

// One icon's markup made safe to inline, looking exactly as before. `prefix` makes its ids its own.
function clean(svg, prefix) {
  let s = svg
    .replace(/<\?xml[^>]*>\s*/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(title|desc|metadata)\b[\s\S]*?<\/\1>/g, '');
  // a gradient that borrows another's stops through href gets its own copy of them (scenes may not hold href)
  s = s.replace(/<(linearGradient|radialGradient)\b([^>]*?)\s(?:xlink:)?href="#([^"]+)"([^>]*?)(\/>|>([\s\S]*?)<\/\1>)/g, (whole, tag, a1, ref, a2, _end, inner) => {
    const from = new RegExp(`<(linearGradient|radialGradient)\\b[^>]*\\sid="${ref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>([\\s\\S]*?)<\\/\\1>`).exec(s);
    if (!from) throw new Error(`gradient refers to #${ref}, which is not in the file`);
    const stops = inner && inner.includes('<stop') ? inner : from[2];
    return `<${tag}${a1}${a2}>${stops}</${tag}>`;
  });
  // <style> rules of the form .a,.b{prop:val;…} become attributes on the elements that carry those classes
  const rules = {};
  for (const [, body] of s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
    for (const [, sels, decls] of body.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
      const props = decls.split(';').map((d) => d.split(':').map((x) => x.trim())).filter(([k, v]) => k && v);
      for (const sel of sels.split(',').map((x) => x.trim())) {
        if (!/^\.[\w-]+$/.test(sel)) throw new Error(`style rule "${sel}" is not a plain class`);
        rules[sel.slice(1)] = [...(rules[sel.slice(1)] ?? []), ...props];
      }
    }
  }
  s = s.replace(/<style[^>]*>[\s\S]*?<\/style>/g, '').replace(/<defs>\s*<\/defs>/g, '');
  s = s.replace(/\sclass="([^"]*)"/g, (_m, cls) => cls.split(/\s+/).flatMap((c) => rules[c] ?? []).map(([k, v]) => ` ${k}="${v}"`).join(''));
  // the root keeps no id (a scene may hold the same icon twice); every other id becomes the icon's own
  s = s.replace(/^\s*<svg\b[^>]*>/, (tag) => tag.replace(/\s(width|height|id|style)="[^"]*"/g, ''));
  for (const id of new Set([...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))) {
    const esc = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    s = s.replace(new RegExp(`\\sid="${esc}"`, 'g'), ` id="${prefix}-${id}"`).replace(new RegExp(`url\\(#${esc}\\)`, 'g'), `url(#${prefix}-${id})`);
  }
  s = s.replace(/\s(role|version|xmlns:xlink|xmlns:svg|data-name|xml:space)="[^"]*"/g, '').replace(/>\s+</g, '><').trim();
  if (UNSAFE.test(s)) throw new Error(`unsafe markup: ${s.match(UNSAFE)[0]}`);
  if (!/^<svg\b[^>]*viewBox="[^"]+"/.test(s)) throw new Error('no viewBox');
  return s;
}

function args() {
  const a = process.argv.slice(2);
  const out = {};
  for (let i = 0; i < a.length; i += 2) out[a[i].replace(/^--/, '')] = a[i + 1];
  for (const k of ['brand', 'aws', 'gcp', 'azure']) if (!out[k]) throw new Error(`usage: node tools/codewalk-icons.mjs --brand <dir> --aws <dir> --gcp <dir> --azure <dir> (missing --${k})`);
  return out;
}

// The first file under dir (the vendor packs nest their folders) whose name passes the test.
function find(dir, test) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { const hit = find(p, test); if (hit) return hit; } else if (test(e.name)) return p;
  }
  return null;
}

const src = args();
const rows = [];
function write(group, name, file, note) {
  if (!file || !fs.existsSync(file)) throw new Error(`${group}/${name}: not found in the source`);
  let svg = clean(fs.readFileSync(file, 'utf8'), `og-${group}-${name}`);
  if (group === 'brand') svg = svg.replace('<path ', '<path fill="currentColor" ');
  fs.mkdirSync(path.join(OUT, group), { recursive: true });
  fs.writeFileSync(path.join(OUT, group, `${name}.svg`), svg + '\n');
  rows.push(`| ${group}/${name} | ${note}: \`${path.basename(file)}\` |`);
}
for (const g of ['brand', 'aws', 'gcp', 'azure']) fs.rmSync(path.join(OUT, g), { recursive: true, force: true });
const version = JSON.parse(fs.readFileSync(path.join(src.brand, 'package.json'), 'utf8')).version;
for (const n of BRAND) write('brand', n, path.join(src.brand, 'icons', `${n}.svg`), `simple-icons ${version}, CC0-1.0`);
for (const [n, [folder, stem]] of Object.entries(AWS)) write('aws', n, path.join(src.aws, folder, '48', `${stem}_48.svg`), 'AWS Architecture Icons');
for (const [n, stem] of Object.entries(GCP)) write('gcp', n, find(src.gcp, (f) => f === `${stem}.svg`), 'Google Cloud icons');
for (const [n, stem] of Object.entries(AZURE)) write('azure', n, find(src.azure, (f) => f.replace(/^\d+-icon-service-/, '') === `${stem}.svg`), 'Azure architecture icons, Microsoft Terms of Use');
fs.writeFileSync(path.join(OUT, 'SOURCES.md'), `# Icon sources

Made by \`node tools/codewalk-icons.mjs\` from each vendor's own download. An icon is named \`<folder>/<name>\`:
\`brand/redis\`, \`aws/s3\`, \`gcp/cloud-run\`, \`azure/functions\`, \`generic/server\`. The \`generic/\` icons are drawn
for oldguy. Vendor icons are unchanged apart from cleaning for inline use; \`brand/\` logos take the scene's colour.
Each vendor allows its icons in architecture diagrams. Every logo stays its owner's trademark: use one only to name
the service it stands for.

| Icon | Source |
|---|---|
${rows.join('\n')}
`);
console.log(`wrote ${rows.length} icons: ${['brand', 'aws', 'gcp', 'azure'].map((g) => `${g} ${rows.filter((r) => r.startsWith(`| ${g}/`)).length}`).join(', ')}`);
