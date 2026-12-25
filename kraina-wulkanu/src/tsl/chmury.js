/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, float, mul, log, max, vec2, cos, sin, length, If, add, smoothstep, mix, clamp, sub, sqrt, vec3, exp, dot } from 'three/tsl';
import { uCy, uD_l, uCh, uNz_l, uWv, uTm, uKs, uMg, uFr } from '../dane.js';


export const cyU = /*@__PURE__*/ Fn( ( [ d, r ] ) => {

	const a = float( uCy.z.negate().add( mul( 2.55, log( max( r, 5. ).div( 20. ) ) ) ) ).toVar();

	return vec2( d.x.mul( cos( a ) ).sub( d.y.mul( sin( a ) ) ), d.x.mul( sin( a ) ).add( d.y.mul( cos( a ) ) ) );

}, { d: 'vec2', r: 'float', return: 'vec2' } );

export const cyK = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const d = vec2( p.sub( uCy.xy ).mul( 1e-3 ) ).toVar();
	const r = float( length( d ) ).toVar();

	If( r.greaterThan( 400. ), () => {

		return 0.;

	} );

	const u = vec2( cyU( d, r ) ).toVar();
	const n = float( uD_l( u.div( 95. ), 6., 0. ).r ).toVar(), n2 = float( uD_l( u.yx.div( 31. ).add( .37 ), 6., 0. ).r ).toVar();
	const c2 = float( u.x.mul( u.x ).sub( u.y.mul( u.y ) ).div( max( r.mul( r ), .01 ) ) ).toVar();
	const bd = float( add( .5, mul( .5, c2 ) ) ).toVar();
	const ew = float( smoothstep( 16., 21.5, r.add( mul( 3., n2.sub( .5 ) ) ) ) ).toVar();
	const so = float( mix( 1., smoothstep( .24, .70, bd.mul( .75 ).add( mul( .55, n.sub( .35 ) ) ).add( mul( .18, n2.sub( .5 ) ) ) ), smoothstep( 38., 120., r ) ) ).toVar();

	return clamp( ew.mul( so ).mul( sub( 1., smoothstep( 290., 390., r.add( mul( 60., n.sub( .5 ) ) ) ) ) ), 0., 1. );

}, { p: 'vec2', return: 'float' } );

export const cyD = /*@__PURE__*/ Fn( ( [ p, z, dt ] ) => {

	const h = float( z.sub( uCh.z ).div( uCh.w.sub( uCh.z ) ) ).toVar();

	If( h.lessThanEqual( 0. ).or( h.greaterThanEqual( 1. ) ), () => {

		return 0.;

	} );

	const d = vec2( p.xy.sub( uCy.xy ) ).toVar();
	const r = float( length( d ).mul( 1e-3 ) ).toVar();
	const re = float( max( r.sub( mul( 11., h ).mul( sqrt( h ) ) ), .1 ) ).toVar();
	const k = float( cyK( uCy.xy.add( d.mul( re.div( max( r, .1 ) ) ) ) ) ).toVar();

	If( k.lessThanEqual( 0. ), () => {

		return 0.;

	} );

	const ht = float( mix( 1., .66, smoothstep( 26., 150., r ) ).mul( add( .72, mul( .28, k ) ) ) ).toVar();
	const u = vec2( cyU( d.mul( 1e-3 ), r ) ).toVar();
	const n0 = float( uNz_l( vec3( u.div( 47. ), z.div( 21000. ) ), 0. ).r ).toVar();
	const n = float( uNz_l( vec3( u.div( 17. ).add( n0.mul( .35 ) ), z.div( 11000. ) ), 0. ).r ).toVar();

	If( dt.greaterThan( .02 ), () => {

		n.assign( n.mul( .55 ).add( n0.mul( .25 ) ).add( mul( .20, mix( .56, uNz_l( vec3( d.yx.div( 3900. ).add( n0 ), z.div( 3900. ) ), 0. ).r, dt ) ) ) );

	} ).Else( () => {

		n.assign( n.mul( .55 ).add( n0.mul( .25 ) ).add( .112 ) );

	} );

	n.assign( mix( n, .62, mul( .45, smoothstep( .55, .95, h.div( ht ) ) ).mul( smoothstep( 26., 60., r ) ) ) );
	const s = float( smoothstep( 0., .45, k ).mul( smoothstep( 0., .05, h ) ).mul( smoothstep( ht, ht.sub( .24 ), h ) ) ).toVar();

	return smoothstep( 0., .42, s.sub( sub( 1., n ).mul( 1.05 ) ) ).mul( add( .6, mul( .4, h ) ) ).mul( uCh.y );

}, { p: 'vec3', z: 'float', dt: 'float', return: 'float' } );

export const chK = /*@__PURE__*/ Fn( ( [ p ] ) => {

	If( uCy.w.greaterThan( .5 ), () => {

		return cyK( p );

	} );

	const q = vec2( p.sub( uWv ).div( 52000. ) ).toVar();
	const a = float( uD_l( q, 6., 0. ).r ).toVar(), b = float( uD_l( vec2( q.y, q.x.negate() ).mul( 3.3 ).add( uWv.mul( .0000040 ) ).add( .31 ), 6., 0. ).r ).toVar();
	const c = float( a.mul( .62 ).add( b.mul( .38 ) ) ).toVar();

	return clamp( c.sub( 1. ).add( uCh.x ).div( .22 ), 0., 1. );

}, { p: 'vec2', return: 'float' } );

export const chD = /*@__PURE__*/ Fn( ( [ p, z, dt ] ) => {

	If( uCy.w.greaterThan( .5 ), () => {

		return cyD( p, z, dt );

	} );

	const h = float( z.sub( uCh.z ).div( uCh.w.sub( uCh.z ) ) ).toVar();

	If( h.lessThanEqual( 0. ).or( h.greaterThanEqual( 1. ) ), () => {

		return 0.;

	} );

	h.subAssign( mul( .17, uD_l( p.xy.sub( uWv.mul( 1.2 ) ).div( 15000. ), 6., 0. ).g ).mul( smoothstep( .45, .95, uCh.x ) ) );

	If( h.lessThanEqual( 0. ), () => {

		return 0.;

	} );

	const k = float( chK( p.xy.add( vec2( 420., 150. ).mul( h ) ) ) ).toVar();

	If( k.lessThanEqual( 0. ), () => {

		return 0.;

	} );

	const ht = float( mix( .30, 1., k.mul( k ) ) ).toVar();
	const s = float( smoothstep( 0., .35, k ).mul( smoothstep( 0., .05, h ) ).mul( smoothstep( 1., .35, h.div( ht ) ) ) ).toVar();

	If( s.lessThanEqual( .01 ), () => {

		return 0.;

	} );

	const q = vec3( p.sub( vec3( uWv.mul( 1.12 ), uTm.negate().mul( 2. ) ) ) ).toVar();
	const n = float( uNz_l( q.div( 4300. ), 0. ).r ).toVar();

	If( dt.greaterThan( .02 ), () => {

		n.assign( n.mul( .70 ).add( mul( .30, mix( .56, uNz_l( q.yzx.div( 930. ), 0. ).r, dt ) ) ) );

	} ).Else( () => {

		n.assign( n.mul( .70 ).add( .168 ) );

	} );

	const t = float( sub( 1., n ).mul( 1.18 ).mul( sub( 1., mul( .35, smoothstep( .75, 1., k ) ) ) ) ).toVar();

	return smoothstep( 0., .26, s.sub( t ) ).mul( add( .55, mul( .45, h ) ) ).mul( uCh.y );

}, { p: 'vec3', z: 'float', dt: 'float', return: 'float' } );

export const chSh = /*@__PURE__*/ Fn( ( [ p ] ) => {

	If( uCh.x.lessThanEqual( .01 ), () => {

		return 1.;

	} );

	const cv = float( clamp( uCh.x.mul( 1.2 ).sub( .35 ), 0., 1. ) ).toVar();

	If( uKs.z.lessThan( .02 ), () => {

		return float( 1. ).sub( mul( .9, cv ) );

	} );

	const g = float( uCh.z.add( mul( .25, uCh.w.sub( uCh.z ) ) ).sub( p.z ) ).toVar();
	const k = float( chK( p.xy.add( uKs.xy.div( max( uKs.z, .05 ) ).mul( max( g, 0. ) ) ) ) ).toVar();
	const s = float( exp( k.negate().mul( k ).mul( 4.5 ).mul( uCh.y ) ) ).toVar();

	return mix( 1., max( s, .03 ), smoothstep( - 900., 100., g ) );

}, { p: 'vec3', return: 'float' } );

export const mgl = /*@__PURE__*/ Fn( ( [ p, z ] ) => {

	const h = float( z.sub( 600. ).div( uMg.y.sub( 600. ) ) ).toVar();

	If( h.greaterThanEqual( 1. ), () => {

		return 0.;

	} );

	const q = vec3( p.sub( vec3( uWv.mul( mix( 1., 7., uMg.w ) ), uTm.negate().mul( mix( 1., 9., uMg.w ) ) ) ) ).toVar();
	const n = float( uNz_l( q.div( mix( 5200., 3400., uMg.w ) ), 0. ).r.mul( .65 ).add( uNz_l( q.zxy.div( 1150. ), 0. ).r.mul( .35 ) ) ).toVar();
	const m = float( 1. ).toVar();

	If( uMg.w.greaterThan( .01 ), () => {

		const s = float( dot( p.xy, uFr.xy ).add( mul( 900., n.sub( .5 ) ) ).sub( sub( 1., h ).mul( 1500. ) ) ).toVar();
		m.assign( mix( 1., smoothstep( 0., 1300., uFr.z.sub( s ) ).mul( smoothstep( 0., 2500., s.sub( uFr.w ) ) ).mul( add( 1., mul( 1.6, exp( max( uFr.z.sub( s ), 0. ).negate().div( 3000. ) ) ) ) ), uMg.w ) );

	} );

	return clamp( sub( 1.02, h ).sub( sub( 1., n ).mul( mix( .95, .75, uMg.w ) ) ).mul( 3.2 ), 0., 1. ).mul( add( .5, mul( .8, n ) ) ).mul( m );

}, { p: 'vec3', z: 'float', return: 'float' } );
