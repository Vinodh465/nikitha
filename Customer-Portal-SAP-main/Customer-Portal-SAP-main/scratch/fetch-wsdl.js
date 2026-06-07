const http = require('http');
const fs = require('fs');

const sapAuth = {
  username: 'K902095',
  password: 'Nikhi@2004'
};

const host = 'AZKTLDS5CP.kcloud.com';
const port = 8000;

function fetchUrl(path) {
  return new Promise((resolve, reject) => {
    const auth = Buffer.from(`${sapAuth.username}:${sapAuth.password}`).toString('base64');
    
    const options = {
      hostname: host,
      port: port,
      path: path,
      method: 'GET',
      headers: {
        'Authorization': `Basic ${auth}`
      }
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
      reject(err);
    });

    req.end();
  });
}

async function run() {
  const urls = [
    { name: 'inquiry_wsdl_1.xml', path: '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100&wsdl=1.1' },
    { name: 'inquiry_wsdl_2.xml', path: '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?sap-client=100&wsdl' },
    { name: 'inquiry_wsdl_3.xml', path: '/sap/bc/srt/scs/sap/zsd_inquiry_srv_2193?wsdl' },
    { name: 'delivery_wsdl_1.xml', path: '/sap/bc/srt/scs/sap/zsd_delivery_srv_2193?sap-client=100&wsdl=1.1' },
    { name: 'delivery_wsdl_2.xml', path: '/sap/bc/srt/scs/sap/zsd_delivery_srv_2193?sap-client=100&wsdl' }
  ];

  for (const item of urls) {
    console.log(`Fetching ${item.path}...`);
    try {
      const res = await fetchUrl(item.path);
      console.log(`Status: ${res.statusCode}`);
      if (res.statusCode === 200) {
        fs.writeFileSync(`scratch/${item.name}`, res.body);
        console.log(`Saved to scratch/${item.name} (${res.body.length} bytes)`);
        break; // If we successfully got a WSDL, we can proceed to delivery or stop
      } else {
        console.log(`Body (excerpt): ${res.body.slice(0, 300)}`);
      }
    } catch (e) {
      console.error(`Error: ${e.message}`);
    }
  }
}

run();
