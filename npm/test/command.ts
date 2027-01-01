import { CLI } from '../src/index.ts';
import { Workspace } from './helper.ts';

/** Collects what is written to it. */
class StringOutput {
  text = '';

  write(text: string): void {
    this.text += text;
  }
}

/** A workspace that the command runs in. */
export class CommandWorkspace extends Workspace {
  /** Runs the command. */
  update(...argv: string[]): { status: number; out: string; err: string } {
    const [stdout, stderr] = [new StringOutput(), new StringOutput()];
    const status = CLI.start({ argv: ['--path', this.root, ...argv], streams: { stdout, stderr } });
    return { status, out: stdout.text, err: stderr.text };
  }
}
