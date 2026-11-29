# scripts/game/rng.gd — Le hasard avec graine, EXACTEMENT comme js/core/rng.js (mulberry32, mixSeed, gauss).
# Mêmes graines → mêmes dés → même partie qu'en version web (le test tools/tests/godot_trace le vérifie).
# GDScript compte sur 64 bits : on refait à la main les calculs 32 bits de JavaScript (|0, >>>, Math.imul).
class_name Rng
extends RefCounted

var a: int


func _init(seed_value: int) -> void:
	a = seed_value


static func i32(x: int) -> int:                    # x | 0
	x = x & 0xFFFFFFFF
	return x - 0x100000000 if x >= 0x80000000 else x


static func urs(x: int, n: int) -> int:            # x >>> n
	return (x & 0xFFFFFFFF) >> n


static func imul(x: int, y: int) -> int:           # Math.imul (sans dépasser 64 bits)
	x = x & 0xFFFFFFFF
	y = y & 0xFFFFFFFF
	var lo := (x & 0xFFFF) * y
	var hi := ((x >> 16) & 0xFFFF) * y
	return i32(lo + ((hi & 0xFFFF) << 16))


# Un tirage entre 0 et 1 (mulberry32)
func next() -> float:
	a = i32(a)
	a = i32(a + 0x6D2B79F5)
	var t := imul(a ^ urs(a, 15), 1 | a)
	t = i32(i32(t + imul(t ^ urs(t, 7), 61 | t)) ^ t)
	return float(urs(t ^ urs(t, 14), 0)) / 4294967296.0


# Mélange deux nombres en une graine 32 bits (niveau × essai × cycle × rival…)
static func mix_seed(x: int, y: int) -> int:
	var h := imul(i32(x) ^ 0x9E3779B9, 0x85EBCA6B) ^ imul(i32(y) + 0x632BE5AB, 0xC2B2AE35)
	h = i32(h)
	h = i32(h ^ urs(h, 15))
	h = imul(h, 0x2C1B3C6D)
	h = i32(h ^ urs(h, 12))
	h = imul(h, 0x297A2D39)
	h = i32(h ^ urs(h, 15))
	return urs(h, 0)


# Tirage « en cloche » (loi normale) : moyenne m, écart e
func gauss(m: float, e: float) -> float:
	var u := maxf(1e-9, next())
	var v := next()
	return m + e * sqrt(-2.0 * log(u)) * cos(2.0 * PI * v)
