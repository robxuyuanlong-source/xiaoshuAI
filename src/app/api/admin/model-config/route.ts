import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/authSession';
import {
  clearActiveModelProfile,
  clearOpenAIModelOverride,
  deleteModelProfile,
  readModelConfig,
  saveModelProfile,
  saveOpenAIModel,
  setActiveModelProfile,
} from '@/lib/modelConfig';
import type { ModelProfilePayload } from '@/lib/modelConfigShared';

type ModelConfigPayload = {
  activate?: unknown;
  activeProfileId?: unknown;
  clearActive?: unknown;
  clearLegacy?: unknown;
  model?: unknown;
  profile?: ModelProfilePayload;
  profileId?: unknown;
};

function jsonError(error: unknown, status = 400) {
  const message = error instanceof Error ? error.message : '模型配置参数无效。';
  return NextResponse.json({ error: message }, { status });
}

function unauthorizedResponse() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

async function requireAdminRequest(req: NextRequest) {
  const user = await getRequestUser(req);
  return user?.role === 'admin';
}

async function readPayload(req: NextRequest) {
  return (await req.json().catch(() => null)) as ModelConfigPayload | null;
}

export async function GET(req: NextRequest) {
  if (!(await requireAdminRequest(req))) {
    return unauthorizedResponse();
  }

  return NextResponse.json({ config: readModelConfig() });
}

export async function POST(req: NextRequest) {
  if (!(await requireAdminRequest(req))) {
    return unauthorizedResponse();
  }

  const payload = await readPayload(req);
  if (!payload?.profile) {
    return jsonError(new Error('缺少模型配置。'));
  }

  try {
    return NextResponse.json({
      config: saveModelProfile(payload.profile, payload.activate !== false),
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(req: NextRequest) {
  if (!(await requireAdminRequest(req))) {
    return unauthorizedResponse();
  }

  const payload = await readPayload(req);
  if (!payload) {
    return jsonError(new Error('缺少模型配置。'));
  }

  try {
    if (payload.profile) {
      return NextResponse.json({
        config: saveModelProfile(payload.profile, payload.activate !== false),
      });
    }

    if (payload.activeProfileId) {
      return NextResponse.json({
        config: setActiveModelProfile(payload.activeProfileId),
      });
    }

    if (payload.clearActive === true) {
      return NextResponse.json({ config: clearActiveModelProfile() });
    }

    if (payload.clearLegacy === true) {
      return NextResponse.json({ config: clearOpenAIModelOverride() });
    }

    if (payload.model) {
      return NextResponse.json({ config: saveOpenAIModel(payload.model) });
    }

    return jsonError(new Error('缺少模型配置动作。'));
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await requireAdminRequest(req))) {
    return unauthorizedResponse();
  }

  const payload = await readPayload(req);

  try {
    if (payload?.profileId) {
      return NextResponse.json({
        config: deleteModelProfile(payload.profileId),
      });
    }

    return NextResponse.json({ config: clearOpenAIModelOverride() });
  } catch (error) {
    return jsonError(error);
  }
}
