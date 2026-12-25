/* TSL: przeniesione z wersji WebGL 2 */
import { float, Fn, vec2, vec3, If, div, min, max, mix, smoothstep, mul, pow, any, lessThan, greaterThan, vec4, clamp, normalize, sub, dot } from 'three/tsl';
import { uPl, uKs, uL_l, uLf, hS, hSw, uLv_s, uLt, uLn_l, uLk } from '../dane.js';
import { VO, inn, iu, WD } from './teren.js';
import { chSh } from './chmury.js';
import { wirSh } from './wiry.js';


export const WC = float( 0.939373 );
export const WS = float( 0.342898 );

export const pbox = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const d = vec2( p.xy.sub( VO ) ).toVar();

	return vec3( d.x.mul( WC ).add( d.y.mul( WS ) ).add( 6000. ).div( 19200. ), d.x.negate().mul( WS ).add( d.y.mul( WC ) ).add( 5600. ).div( 11200. ), p.z.sub( 900. ).div( 16000. ) );

}, { p: 'vec3', return: 'vec3' } );

export const plumeSh = /*@__PURE__*/ Fn( ( [ p ] ) => {

	If( uPl.lessThanEqual( 0. ).or( uKs.z.lessThan( .005 ) ), () => {

		return 1.;

	} );

	const a = vec3( pbox( p ) ).toVar(), d = vec3( pbox( p.add( uKs.mul( 1000. ) ) ).sub( a ) ).toVar();
	const i = vec3( div( 1., d ) ).toVar(), t0 = vec3( vec3( .004 ).sub( a ).mul( i ) ).toVar(), t1 = vec3( vec3( .996 ).sub( a ).mul( i ) ).toVar(), mn = vec3( min( t0, t1 ) ).toVar(), mx = vec3( max( t0, t1 ) ).toVar();
	const n = float( max( max( mn.x, mn.y ), max( mn.z, 0. ) ) ).toVar(), f = float( min( mx.x, min( mx.y, mx.z ) ) ).toVar();

	If( f.lessThan( n ), () => {

		return 1.;

	} );

	const q = vec3( a.add( d.mul( n.add( .02 ) ) ) ).toVar();
	const s2 = vec2( uL_l( q, 0. ).rg ).toVar();
	const s = float( mix( s2.r, s2.g, uLf ) ).toVar();

	return mix( 1., s, uPl );

}, { p: 'vec3', return: 'float' } );

export const sunSh = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const k = float( inn( p.xy ) ).toVar();
	const a = float( 1. ).toVar(), b = float( 1. ).toVar();

	If( k.greaterThan( 0. ), () => {

		a.assign( smoothstep( - 5., 7., p.z.sub( hS( iu( p.xy ) ) ) ) );

	} );

	If( k.lessThan( 1. ), () => {

		b.assign( smoothstep( - 20., 30., p.z.sub( hSw( p.xy.div( WD ).add( .5 ) ) ) ) );

	} );

	return mix( b, a, k ).mul( plumeSh( p ) ).mul( chSh( p ) ).mul( wirSh( p ) );

}, { p: 'vec3', return: 'float' } );

export const LO = vec2( 8400., 6400. );
export const LS = float( 12288. );

export const bb = /*@__PURE__*/ Fn( ( [ x_immutable ] ) => {

	const x = float( x_immutable ).toVar();
	x.assign( max( x, 0. ) );

	return vec3( 1., mul( .235, pow( x, .55 ) ).add( .02 ), mul( .030, x ).mul( x ) ).mul( x ).mul( x ).mul( 1.55 );

}, { x: 'float', return: 'vec3' } );

export const lavaAt = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const q = vec2( p.sub( LO ).div( LS ).add( .5 ) ).toVar();

	If( any( lessThan( q, vec2( .002 ) ) ).or( any( greaterThan( q, vec2( .998 ) ) ) ), () => {

		return vec4( 0. );

	} );

	const a = vec4( uLv_s( q.mul( vec2( .5, 1. ) ) ) ).toVar(), b = vec4( uLv_s( q.mul( vec2( .5, 1. ) ).add( vec2( .5, 0. ) ) ) ).toVar();
	const on = float( smoothstep( a.r.sub( .012 ), a.r.add( .004 ), uLt.add( .0 ) ) ).toVar();

	return vec4( a.g.mul( on ), a.b, b.b, clamp( uLt.sub( a.r ).mul( 3. ), 0., 1. ) );

}, { p: 'vec2', return: 'vec4' } );

export const lavaDir = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const q = vec2( p.sub( LO ).div( LS ).add( .5 ) ).toVar();

	return normalize( uLv_s( q.mul( vec2( .5, 1. ) ).add( vec2( .5, 0. ) ) ).rg.mul( 2. ).sub( 1. ).add( 1e-4 ) );

}, { p: 'vec2', return: 'vec2' } );

export const lavaGlow = /*@__PURE__*/ Fn( ( [ p, z ] ) => {

	const q = vec2( p.sub( LO ).div( LS ).add( .5 ) ).toVar();
	const g = vec3( 0. ).toVar();
	const e = vec2( min( q, sub( 1., q ) ) ).toVar();
	const k = float( smoothstep( 0., .06, min( e.x, e.y ) ) ).toVar();

	If( k.greaterThan( 0. ), () => {

		const s = float( uLn_l( q, 2. ).r.mul( .55 ).add( uLn_l( q, 3.5 ).r.mul( .8 ) ).add( uLn_l( q, 5. ).r.mul( 1.0 ) ) ).toVar();
		g.addAssign( vec3( 1., .22, .035 ).mul( s ).mul( .55 ).mul( k ) );

	} );

	const d = vec3( vec3( p, z ).sub( vec3( VO, 3420. ) ) ).toVar();
	const r2 = float( dot( d, d ) ).toVar();
	g.addAssign( vec3( 1., .24, .045 ).mul( uLk ).mul( 2.6 ).mul( 160000. ).div( r2.add( 90000. ) ).mul( smoothstep( - 900., 200., z.sub( 2500. ) ) ) );

	return g;

}, { p: 'vec2', z: 'float', return: 'vec3' } );
