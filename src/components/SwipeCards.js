import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Modal,
  Animated,
  PanResponder,
} from 'react-native';

const { width, height } = Dimensions.get('window');
const SWIPE_THRESHOLD = width * 0.25;

export default function SwipeCards({ events = [], onSwipe, onClose }) {
  const [cardIndex, setCardIndex] = useState(0);
  const position = useRef(new Animated.ValueXY()).current;

  const getCategoryIcon = (tags = []) => {
    if (tags.includes('food')) return '🍜';
    if (tags.includes('music')) return '🎵';
    if (tags.includes('art')) return '🎨';
    if (tags.includes('history')) return '🏛️';
    return '📍';
  };

  const forceSwipe = (direction) => {
    const x = direction === 'right' ? width * 1.4 : -width * 1.4;
    Animated.timing(position, {
      toValue: { x, y: 0 },
      duration: 240,
      useNativeDriver: false,
    }).start(() => onSwipeComplete(direction));
  };

  const onSwipeComplete = (direction) => {
    const item = events[cardIndex];
    position.setValue({ x: 0, y: 0 });
    const nextIdx = cardIndex + 1;
    setCardIndex(nextIdx);
    if (item && onSwipe) {
      onSwipe(item, direction);
    }
    if (nextIdx >= events.length && onClose) {
      onClose();
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gesture) => {
        position.setValue({ x: gesture.dx, y: gesture.dy * 0.3 });
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dx > SWIPE_THRESHOLD) {
          forceSwipe('right');
        } else if (gesture.dx < -SWIPE_THRESHOLD) {
          forceSwipe('left');
        } else {
          Animated.spring(position, {
            toValue: { x: 0, y: 0 },
            friction: 6,
            useNativeDriver: false,
          }).start();
        }
      },
    })
  ).current;

  const rotate = position.x.interpolate({
    inputRange: [-width / 2, 0, width / 2],
    outputRange: ['-10deg', '0deg', '10deg'],
    extrapolate: 'clamp',
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [0, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const nopeOpacity = position.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const currentEvent = events[cardIndex];

  return (
    <Modal visible={true} transparent={true} animationType="slide">
      <View style={styles.container}>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeText}>✕</Text>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>探索台北活動</Text>
        <Text style={styles.headerSubtitle}>左滑略過 • 右滑立即前往</Text>

        <View style={styles.swiperContainer}>
          {currentEvent ? (
            <Animated.View
              {...panResponder.panHandlers}
              style={[
                styles.card,
                {
                  transform: [
                    { translateX: position.x },
                    { translateY: position.y },
                    { rotate },
                  ],
                },
              ]}
            >
              <Animated.View style={[styles.badge, styles.likeBadge, { opacity: likeOpacity }]}>
                <Text style={styles.likeText}>想去！</Text>
              </Animated.View>
              <Animated.View style={[styles.badge, styles.nopeBadge, { opacity: nopeOpacity }]}>
                <Text style={styles.nopeText}>略過</Text>
              </Animated.View>

              <View style={styles.cardHeader}>
                <Text style={styles.categoryIcon}>{getCategoryIcon(currentEvent.tags)}</Text>
                <Text style={styles.cardTitle}>{currentEvent.title}</Text>
              </View>

              <Text style={styles.cardDescription}>{currentEvent.description}</Text>

              <View style={styles.tagsContainer}>
                {(currentEvent.tags || []).map((tag, idx) => (
                  <View key={idx} style={styles.tag}>
                    <Text style={styles.tagText}>#{tag}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.timeText}>
                  🕐 {currentEvent.start_time || '全天開放'} - {currentEvent.end_time || '夜間'}
                </Text>
                {currentEvent.distance && (
                  <Text style={styles.distanceText}>
                    📍 距離 {currentEvent.distance.toFixed(2)} km
                  </Text>
                )}
              </View>
            </Animated.View>
          ) : (
            <View style={[styles.card, { justifyContent: 'center', alignItems: 'center' }]}>
              <Text style={{ fontSize: 40, marginBottom: 12 }}>🎉</Text>
              <Text style={styles.cardTitle}>已瀏覽完所有推薦活動</Text>
            </View>
          )}
        </View>

        {currentEvent && (
          <View style={styles.buttonsContainer}>
            <TouchableOpacity
              style={[styles.actionButton, styles.passButton]}
              onPress={() => forceSwipe('left')}
            >
              <Text style={styles.buttonIcon}>✕</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, styles.likeButton]}
              onPress={() => forceSwipe('right')}
            >
              <Text style={styles.buttonIcon}>♥</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  closeText: { color: 'white', fontSize: 24, fontWeight: 'bold' },
  headerTitle: { color: 'white', fontSize: 28, fontWeight: 'bold', marginBottom: 5 },
  headerSubtitle: { color: '#AAA', fontSize: 14, marginBottom: 20 },
  swiperContainer: {
    width: width,
    height: height * 0.56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: width * 0.85,
    height: height * 0.52,
    borderRadius: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.78)', // 深色半透明毛玻璃底色
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',   // 玻璃高光細邊框
    padding: 25,
    justifyContent: 'space-between',
  },
  cardTitle: { fontSize: 24, fontWeight: 'bold', color: '#F8FAFC', textAlign: 'center' },
  cardDescription: { fontSize: 15, color: '#CBD5E1', lineHeight: 22, textAlign: 'center' },
  tag: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  tagText: { color: '#7DD3FC', fontSize: 12, fontWeight: '600' },
  badge: {
    position: 'absolute',
    top: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 3,
    borderRadius: 10,
    zIndex: 5,
  },
  likeBadge: { left: 20, borderColor: '#4ECDC4', transform: [{ rotate: '-12deg' }] },
  nopeBadge: { right: 20, borderColor: '#FF6B6B', transform: [{ rotate: '12deg' }] },
  likeText: { color: '#4ECDC4', fontSize: 22, fontWeight: '800' },
  nopeText: { color: '#FF6B6B', fontSize: 22, fontWeight: '800' },
  cardHeader: { alignItems: 'center', marginTop: 10 },
  categoryIcon: { fontSize: 56, marginBottom: 12 },
  cardTitle: { fontSize: 24, fontWeight: 'bold', color: '#333', textAlign: 'center' },
  cardDescription: { fontSize: 15, color: '#666', lineHeight: 22, textAlign: 'center' },
  tagsContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  tag: { backgroundColor: '#F0F0F0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15 },
  tagText: { color: '#666', fontSize: 12, fontWeight: '600' },
  cardFooter: { borderTopWidth: 1, borderTopColor: '#EEE', paddingTop: 12, alignItems: 'center', gap: 4 },
  timeText: { fontSize: 13, color: '#888' },
  distanceText: { fontSize: 13, color: '#4A90E2', fontWeight: 'bold' },
  buttonsContainer: { flexDirection: 'row', gap: 30, marginTop: 20 },
  actionButton: {
    width: 66,
    height: 66,
    borderRadius: 33,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  passButton: { backgroundColor: '#FF6B6B' },
  likeButton: { backgroundColor: '#4ECDC4' },
  buttonIcon: { fontSize: 30, color: 'white', fontWeight: 'bold' },
});