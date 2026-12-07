import { useRef, useState, useCallback } from 'react';
import {View, Text, Pressable, StyleSheet, Modal, ScrollView, TouchableWithoutFeedback} from 'react-native';
import { Colors, Radius, Spacing } from '../theme';

const ITEM_HEIGHT = 52;
const VISIBLE_ITEMS = 5;
const PICKER_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));
const PERIODS = ['AM', 'PM'];

function WheelColumn({ items, selectedIndex, onChange }) {
  const ref = useRef(null);

  const scrollToIndex = useCallback((index, animated = true) => {
    ref.current?.scrollTo({ y: index * ITEM_HEIGHT, animated });
  }, []);

  const handleMomentumEnd = (e) => {
    const index = Math.round(e.nativeEvent.contentOffset.y / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(index, items.length - 1));
    onChange(clamped);
    scrollToIndex(clamped);
  };

  return (
    <View style={styles.wheelWrap}>
      {/* Selection highlight */}
      <View style={styles.selectionBar} pointerEvents="none" />

      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        onMomentumScrollEnd={handleMomentumEnd}
        contentContainerStyle={{ paddingVertical: ITEM_HEIGHT * 2 }}
        onLayout={() => scrollToIndex(selectedIndex, false)}
      >
        {items.map((item, i) => (
          <Pressable key={item} onPress={() => { onChange(i); scrollToIndex(i); }}>
            <View style={styles.wheelItem}>
              <Text style={[styles.wheelText, i === selectedIndex && styles.wheelTextSelected]}>
                {item}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function parseInitial(str) {
  if (!str?.trim()) return { hIdx: 11, mIdx: 0, pIdx: 0 }; // default 12:00 AM
  const match = str.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return { hIdx: 11, mIdx: 0, pIdx: 0 };
  const hIdx = parseInt(match[1], 10) - 1;
  const mIdx = Math.round(parseInt(match[2], 10) / 5);
  const pIdx = match[3].toUpperCase() === 'PM' ? 1 : 0;
  return {
    hIdx: Math.max(0, Math.min(hIdx, 11)),
    mIdx: Math.max(0, Math.min(mIdx, 11)),
    pIdx,
  };
}

export default function TimeInput({ setTime, initialTime, error, label, defaultTime }) {
  const initial = parseInitial(initialTime?.trim() ? initialTime : defaultTime);
  const [show, setShow] = useState(false);
  const [picked, setPicked] = useState(!!initialTime?.trim());
  const [hIdx, setHIdx] = useState(initial.hIdx);
  const [mIdx, setMIdx] = useState(initial.mIdx);
  const [pIdx, setPIdx] = useState(initial.pIdx);

  const display = `${HOURS[hIdx]}:${MINUTES[mIdx]} ${PERIODS[pIdx]}`;

  const handleDone = () => {
    setShow(false);
    setPicked(true);
    setTime(display);
  };

  return (
    <View>
      <Pressable
        style={[styles.btn, !picked && styles.btnEmpty, !picked && error && styles.btnError]}
        onPress={() => setShow(true)}
      >
        <Text style={[styles.btnText, !picked && styles.btnTextEmpty]}>
          {picked ? display : 'Tap to select'}
        </Text>
      </Pressable>
      {!picked && error && <Text style={styles.errorText}>Required</Text>}

      <Modal visible={show} transparent animationType="slide">
        <Pressable style={styles.overlay} onPress={() => setShow(false)}>
          <Pressable style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Pressable onPress={() => setShow(false)} hitSlop={12}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Text style={styles.sheetTitle}>{label ?? 'Select Time'}</Text>
              <Pressable onPress={handleDone} hitSlop={12}>
                <Text style={styles.doneText}>Done</Text>
              </Pressable>
            </View>

            <View style={styles.wheelsRow}>
              <WheelColumn items={HOURS} selectedIndex={hIdx} onChange={setHIdx} />
              <Text style={styles.colon}>:</Text>
              <WheelColumn items={MINUTES} selectedIndex={mIdx} onChange={setMIdx} />
              <WheelColumn items={PERIODS} selectedIndex={pIdx} onChange={setPIdx} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnEmpty: {
    borderColor: Colors.border,
  },
  btnError: {
    borderColor: '#E07A5F',
  },
  errorText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 12,
    color: '#E07A5F',
    marginTop: 4,
  },
  btnText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 18,
    color: Colors.primary,
  },
  btnTextEmpty: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 16,
    color: Colors.textTertiary,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sheetTitle: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 16,
    color: Colors.textPrimary,
  },
  cancelText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 16,
    color: Colors.textSecondary,
  },
  doneText: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 16,
    color: Colors.primary,
  },
  wheelsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: PICKER_HEIGHT,
    paddingHorizontal: Spacing.xl,
    gap: 4,
  },
  wheelWrap: {
    flex: 1,
    height: PICKER_HEIGHT,
    overflow: 'hidden',
  },
  selectionBar: {
    position: 'absolute',
    top: ITEM_HEIGHT * 2,
    left: 0,
    right: 0,
    height: ITEM_HEIGHT,
    backgroundColor: Colors.primaryPale,
    borderRadius: Radius.md,
  },
  wheelItem: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelText: {
    fontFamily: 'DMSans_400Regular',
    fontSize: 22,
    color: Colors.textTertiary,
  },
  wheelTextSelected: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 26,
    color: Colors.textPrimary,
  },
  colon: {
    fontFamily: 'DMSans_600SemiBold',
    fontSize: 28,
    color: Colors.textPrimary,
    marginBottom: 4,
  },
});
