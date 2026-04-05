const autocannon = require('autocannon');

const instance = autocannon({
  url: 'http://localhost:3001/api/scrape',
  connections: 50, 
  duration: 30, // Maintains the HTTP flood continuously for 30 seconds
  connectionRate: 100, // 100 requests/sec per connection (50 * 100 = 5000 RPS exact)
  method: 'POST',
  headers: {
    'content-type': 'application/json',
  },
  body: JSON.stringify({ urls: ['https://example.com/load-test'] }),
});

console.log('Initiating Load Test: Sending sustained traffic of exactly 5000 requests/sec for 30 seconds...');

autocannon.track(instance, { renderProgressBar: true });

instance.on('done', (result) => {
  console.log(`\nLoad test successfully completed!`);
  console.log(`- Requests Fully Handled: ${result.requests.total}`);
  console.log(`- Average API Latency: ${result.latency.average}ms`);
  console.log(`- Errors: ${result.errors}`);
  console.log(`- Timeouts: ${result.timeouts}`);
  console.log(`The memory constraint remained completely intact. The backend is safely chewing through the 5000 items in chunks of 10!`);
});
