const http = require('http');

const host = 'AZKTLDS5CP.kcloud.com';
const port = 8000;

function fetchUrl(path) {
  return new Promise((resolve) => {
    const options = {
      hostname: host,
      port: port,
      path: path,
      method: 'GET'
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data
        });
      });
    });

    req.on('error', (err) => {
      resolve({ statusCode: 999, body: err.message });
    });

    req.end();
  });
}

async function run() {
  const path = '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100&wsdl=1.1&sap-user=K902095&sap-password=Nikhi@2004';
  console.log(`Fetching WSDL with URL credentials: ${path}...`);
  const res = await fetchUrl(path);
  console.log(`Status: ${res.statusCode}`);
  console.log(`Body (first 600 chars):`);
  console.log(res.body.slice(0, 600));
}

run();
