import Docker from "dockerode";

export interface DockerAdapter {
  listContainers(): Promise<Docker.ContainerInfo[]>;
  inspectContainer(id: string): Promise<Docker.ContainerInspectInfo>;
  restartContainer(id: string): Promise<void>;
  stopContainer(id: string): Promise<void>;
  removeContainer(id: string): Promise<void>;
  createContainer(options: Docker.ContainerCreateOptions): Promise<Docker.Container>;
  startContainer(id: string): Promise<void>;
}

export class DockerodeAdapter implements DockerAdapter {
  private readonly client: Docker;

  constructor(socketPath = process.env.WCP_DOCKER_SOCKET ?? "/var/run/docker.sock") {
    this.client = new Docker({ socketPath });
  }

  public async listContainers(): Promise<Docker.ContainerInfo[]> {
    return this.client.listContainers({ all: true });
  }

  public async inspectContainer(id: string): Promise<Docker.ContainerInspectInfo> {
    return this.client.getContainer(id).inspect();
  }

  public async restartContainer(id: string): Promise<void> {
    await this.client.getContainer(id).restart();
  }

  public async stopContainer(id: string): Promise<void> {
    await this.client.getContainer(id).stop().catch(() => undefined);
  }

  public async removeContainer(id: string): Promise<void> {
    await this.client.getContainer(id).remove({ force: true });
  }

  public async createContainer(
    options: Docker.ContainerCreateOptions
  ): Promise<Docker.Container> {
    return this.client.createContainer(options);
  }

  public async startContainer(id: string): Promise<void> {
    await this.client.getContainer(id).start();
  }
}
