import cluster from "cluster";
import http from "http";
import { availableParallelism } from "os";
import { buildServer } from "./server.js";

const PORT = Number(process.env.PORT) || 4000;

if (cluster.isPrimary) {
  const cpuCount = availableParallelism() - 1;
  const workers: number[] = [];
  let current = 0;

  console.log(`Primary started. Spawning ${cpuCount} workers...`);

  for (let i = 1; i <= cpuCount; i++) {
    const workerPort = PORT + i;
    const worker = cluster.fork({ WORKER_PORT: workerPort });
    workers.push(workerPort);
  }

  const balancer = http.createServer((req, res) => {
    const targetPort = workers[current];
    current = (current + 1) % workers.length;

    const options = {
      hostname: "localhost",
      port: targetPort,
      path: req.url,
      method: req.method,
      headers: req.headers,
    };

    const proxy = http.request(options, (workerRes) => {
      res.writeHead(
        workerRes.statusCode ?? 200, workerRes.headers
    
    );
      workerRes.pipe(res);
    });

    req.pipe(proxy);
  });

  balancer.listen(PORT, () => {
    console.log(`Load balancer listening on port ${PORT}`);
  });

} else {
  const app = buildServer();
  const workerPort = Number(process.env.WORKER_PORT);
  if(workerPort) {
      app.listen({port: workerPort}, () => {
          console.log(`Worker ${process.pid} listening on port ${workerPort}`);
        });
    } 
}
