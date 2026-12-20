import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';

import { updateSettings } from '@/state/store';
import { setupApp } from '@/test-utils/render';

import { cue } from '../feedback';
import { releaseSounds } from '../sound';

describe('game feedback cues', () => {
  beforeEach(() => {
    setupApp();
    releaseSounds();
    jest.clearAllMocks();
  });

  it('gives a miss a soft tap, different from a correct answer, and never the error buzz', () => {
    cue.correct();
    cue.wrong();
    expect(Haptics.impactAsync).toHaveBeenNthCalledWith(1, Haptics.ImpactFeedbackStyle.Light);
    expect(Haptics.impactAsync).toHaveBeenNthCalledWith(2, Haptics.ImpactFeedbackStyle.Soft);
    expect(Haptics.notificationAsync).not.toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error);
  });

  it('keeps the strongest cue for achievements', () => {
    cue.achievement();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Success);
  });

  it('respects the silent switch and mixes with other audio', () => {
    cue.correct();
    expect(createAudioPlayer).toHaveBeenCalledTimes(1);
    expect(setAudioModeAsync).toHaveBeenCalledWith(expect.objectContaining({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }));
  });

  it('stays silent and still when the person turns sounds and vibration off', () => {
    updateSettings({ sound: false, haptics: false });
    cue.correct();
    cue.wrong();
    cue.achievement();
    cue.category('focus');
    expect(createAudioPlayer).not.toHaveBeenCalled();
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });
});
