/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, float, mul, log, max, vec2, cos, sin, length, If, add, smoothstep, mix, clamp, sub, sqrt, vec3, dot, floor, mod, step, fract, Loop, Break, abs, Continue, select, div, vec4, exp } from 'three/tsl';
import { uCy, uD_l, uCh, uNz_l, uWv, uCq, uTm, uCb, uCg, uKs, uMg, uFr } from '../dane.js';
import { h2 } from './szum.js';
import { H, gn } from './kafelki.js';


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

export const chK0 = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const q = vec2( p.sub( uWv ).div( 52000. ) ).toVar();
	const a = float( uD_l( q, 6., 0. ).r ).toVar(), b = float( uD_l( vec2( q.y, q.x.negate() ).mul( 3.3 ).add( uWv.mul( .0000040 ) ).add( .31 ), 6., 0. ).r ).toVar();
	const c = float( a.mul( .62 ).add( b.mul( .38 ) ) ).toVar();

	return clamp( c.sub( 1. ).add( uCq.z ).div( .22 ), 0., 1. );

}, { p: 'vec2', return: 'float' } );

export const chD0 = /*@__PURE__*/ Fn( ( [ p, z, dt ] ) => {

	const h = float( z.sub( uCq.x ).div( uCq.y.sub( uCq.x ) ) ).toVar();

	If( h.lessThanEqual( 0. ).or( h.greaterThanEqual( 1. ) ), () => {

		return 0.;

	} );

	h.subAssign( mul( .17, uD_l( p.xy.sub( uWv.mul( 1.2 ) ).div( 15000. ), 6., 0. ).g ).mul( smoothstep( .45, .95, uCq.z ) ) );

	If( h.lessThanEqual( 0. ), () => {

		return 0.;

	} );

	const k = float( chK0( p.xy.add( vec2( 420., 150. ).mul( h ) ) ) ).toVar();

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

export const cW = vec2( 0.939373, 0.342898 );

/* warstwa z pojedynczych kłębków: S — wielkość kłębka [m]; x: ile chmury, y: miejsce w fali (wały) */

export const waK = /*@__PURE__*/ Fn( ( [ p, S, po ] ) => {

	const q = vec2( p.sub( uWv ) ).toVar();
	const M = float( max( S.mul( 52. ), 34000. ) ).toVar();
	const g = float( uD_l( q.div( M ), 6., 0. ).g ).toVar(), g2 = float( uD_l( vec2( q.y, q.x.negate() ).div( M.mul( .37 ) ).add( .3 ), 6., 0. ).g ).toVar();
	const w = float( add( .5, mul( .5, sin( dot( q, cW ).div( S.mul( 2.6 ) ).mul( 6.2831853 ).add( mul( 9., g.sub( .5 ) ) ).add( mul( 5., g2.sub( .5 ) ) ) ) ) ) ).toVar();

	return clamp( g.sub( .5 ).mul( 1.7 ).add( g2.sub( .5 ).mul( .8 ) ).add( mul( .30, w.sub( .5 ) ) ).add( po ), 0., 1. );

}, { p: 'vec2', S: 'float', po: 'float', return: 'float' } );

export const waD = /*@__PURE__*/ Fn( ( [ p, z, S, z0, z1, po, dt ] ) => {

	const h = float( z.sub( z0 ).div( z1.sub( z0 ) ) ).toVar();

	If( h.lessThanEqual( 0. ).or( h.greaterThanEqual( 1. ) ), () => {

		return 0.;

	} );

	const k = float( waK( p.xy, S, po ) ).toVar();

	If( k.lessThanEqual( 0. ), () => {

		return 0.;

	} );

	const w = vec2( p.xy.sub( uWv ) ).toVar();
	const q = vec2( w.add( mul( .55, S ).mul( vec2( sin( w.y.div( S.mul( 3.1 ) ) ), sin( w.x.div( S.mul( 2.7 ) ) ) ) ) ).div( S.mul( 4.6 ) ) ).toVar();
	const c = float( uNz_l( vec3( q, h.mul( .16 ) ), 0. ).r ).toVar(), c2 = float( uNz_l( vec3( q.y.mul( .63 ).add( .4 ), q.x.mul( .63 ), add( .5, h.mul( .1 ) ) ), 0. ).r ).toVar();
	const n = float( c.mul( .62 ).add( c2.mul( .38 ) ) ).toVar();

	If( dt.greaterThan( .02 ), () => {

		n.assign( mix( n, n.mul( .86 ).add( mul( .14, uNz_l( vec3( p.xy.sub( uWv ).div( S.mul( 1.15 ) ), z.div( S.mul( 1.15 ) ) ), 0. ).r ) ), dt ) );

	} );

	const s = float( k.mul( smoothstep( 0., .22, h ) ).mul( smoothstep( 1., .45, h ) ) ).toVar();

	return smoothstep( 0., .26, s.sub( sub( 1., n ).mul( 1.55 ) ).add( .16 ) );

}, { p: 'vec3', z: 'float', S: 'float', z0: 'float', z1: 'float', po: 'float', dt: 'float', return: 'float' } );

/* soczewkowate: gładkie talerze w fali za górami, stoją w miejscu; x: odległość od środka (0–1), y: los, z: czy jest */

export const soK = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const u = vec2( vec2( dot( p, cW ), dot( p, vec2( cW.y.negate(), cW.x ) ) ).mul( 1e-3 ) ).toVar();
	const cx_ = float( floor( u.x.div( 14. ) ) ).toVar();
	const v = float( u.y.div( 19. ).add( mul( .5, mod( cx_, 2. ) ) ) ).toVar();
	const cy_ = float( floor( v ) ).toVar();
	const id = vec2( cx_.add( 40. ), cy_.add( 40. ) ).toVar();
	const a = float( h2( id ) ).toVar(), b = float( h2( id.add( 17. ) ) ).toVar(), c = float( h2( id.add( 31. ) ) ).toVar();
	const m = vec2( cx_.add( .5 ).mul( 14. ).add( b.sub( .5 ).mul( 3.6 ) ), cy_.add( .5 ).sub( mul( .5, mod( cx_, 2. ) ) ).mul( 19. ).add( c.sub( .5 ).mul( 4. ) ) ).toVar();
	const e = vec2( u.sub( m ).div( vec2( add( 3.3, mul( 1.6, b ) ), add( 6.2, mul( 2.2, c ) ) ) ) ).toVar();
	e.x.addAssign( mul( .16, e.y ).mul( e.y ) );
	const x = float( p.x.mul( 1e-3 ) ).toVar();

	return vec3( length( e ), a, step( a, .60 ).mul( step( - 22., x ) ).mul( step( x, 34. ) ) );

}, { p: 'vec2', return: 'vec3' } );

export const soD = /*@__PURE__*/ Fn( ( [ p, z ] ) => {

	If( z.lessThan( 5700. ).or( z.greaterThan( 8900. ) ), () => {

		return 0.;

	} );

	const k = vec3( soK( p ) ).toVar();

	If( k.z.lessThan( .5 ).or( k.x.greaterThanEqual( 1. ) ), () => {

		return 0.;

	} );

	const r2 = float( k.x.mul( k.x ) ).toVar();
	const zc = float( add( 5900., mul( 1000., fract( k.y.mul( 7.3 ) ) ) ) ).toVar();
	const o = float( 0. ).toVar();
	const n = float( add( 2., floor( fract( k.y.mul( 13.7 ) ).mul( 2.99 ) ) ) ).toVar();

	Loop( 4, ( { i } ) => {

		const f = float( i ).toVar();

		If( f.greaterThanEqual( n ), () => {

			Break();

		} );

		const R_ = float( sub( 1., mul( .13, abs( f.sub( 1. ) ) ) ).sub( mul( .10, fract( k.y.mul( add( 29., f.mul( 11. ) ) ) ) ) ) ).toVar();
		const q = float( sub( 1., r2.div( R_.mul( R_ ) ) ) ).toVar();

		If( q.lessThanEqual( 0. ), () => {

			Continue();

		} );

		const zz = float( zc.add( f.mul( 560. ) ).add( mul( 420., q ) ) ).toVar();
		const H = float( add( 230., mul( 170., fract( k.y.mul( add( 41., f.mul( 7. ) ) ) ) ) ).mul( sqrt( q ) ).mul( 1.35 ) ).toVar();
		o.assign( max( o, smoothstep( 0., .8, sub( 1., abs( z.sub( zz ) ).div( H ) ) ) ) );

	} );

	return o.mul( .55 );

}, { p: 'vec2', z: 'float', return: 'float' } );

/* chmura burzowa: wieża, młodsze wieże po stronie nawietrznej, kowadło z lodu ciągnące się z wiatrem i smuga deszczu; [km], H od spodu chmury */

export const cbA = /*@__PURE__*/ Fn( ( [ u ] ) => {

	const ax = float( u.x.sub( 2. ) ).toVar();
	const sx = float( select( ax.greaterThan( 0. ), 33., 10.5 ) ).toVar();
	const g = float( uD_l( vec2( u.x.div( 64. ).add( .2 ), u.y.div( 30. ).add( .1 ) ), 6., 0. ).g ).toVar();

	return length( vec2( ax.div( sx ), u.y.div( add( 12.5, mul( .20, max( ax, 0. ) ) ) ) ) ).add( mul( .55, g.sub( .5 ) ) );

}, { u: 'vec2', return: 'float' } );

export const cbR0 = /*@__PURE__*/ Fn( ( [ H ] ) => {

	return mix( 6.8, 5.6, smoothstep( 0., 4., H ) ).add( mul( 2.4, smoothstep( 6.3, 9.2, H ) ) );

}, { H: 'float', return: 'float' } );

export const cbD = /*@__PURE__*/ Fn( ( [ p, z, dt ] ) => {

	const d = vec2( p.xy.sub( uCb.xy ) ).toVar();
	const u = vec2( vec2( dot( d, cW ), dot( d, vec2( cW.y.negate(), cW.x ) ) ).mul( 1e-3 ) ).toVar();

	If( u.x.lessThan( - 20. ).or( u.x.greaterThan( 42. ) ).or( abs( u.y ).greaterThan( 25. ) ), () => {

		return 0.;

	} );

	const H = float( z.sub( 2300. ).mul( 1e-3 ) ).toVar();

	If( H.lessThan( 0. ), () => {

		const n = float( uD_l( vec2( u.x.div( 9. ).add( H.mul( .05 ) ), u.y.div( 9. ) ), 6., 0. ).g ).toVar();
		const r = float( length( u.sub( vec2( mul( .4, H ), 0. ) ).div( vec2( 4.4, 5.4 ) ) ) ).toVar();

		return smoothstep( 1., .45, r.add( mul( .9, n.sub( .5 ) ) ) ).mul( .085 ).mul( smoothstep( - 1.62, - 1.3, H ) );

	} );

	If( H.greaterThan( 11.2 ), () => {

		return 0.;

	} );

	const an = float( 0. ).toVar();

	If( H.greaterThan( 7.2 ), () => {

		const e = float( cbA( u ) ).toVar();

		If( e.lessThan( 1. ), () => {

			const fs = float( uD_l( vec2( u.x.div( 70. ).add( .3 ), u.y.div( 11. ) ), 6., 0. ).g.mul( .6 ).add( uD_l( vec2( u.x.div( 31. ), u.y.div( 5. ).add( .4 ) ), 6., 0. ).r.mul( .4 ) ) ).toVar();
			const lo = float( add( 7.7, mul( 1.35, smoothstep( .10, .95, e ) ) ).sub( mul( .35, fs.sub( .5 ) ) ) ).toVar(), hi = float( sub( 9.75, mul( .35, e ) ) ).toVar();
			an.assign( smoothstep( 1., .62, e.add( mul( .5, fs.sub( .5 ) ) ) ).mul( smoothstep( lo, lo.add( .55 ), H ) ).mul( smoothstep( hi.add( .12 ), hi.sub( .25 ), H ) ).mul( add( .25, mul( .95, fs ) ) ).mul( mix( .62, .26, e ) ) );

		} );

	} );

	const q = vec3( p.sub( vec3( uTm.mul( 2. ).mul( cW ), uTm.mul( 7. ) ) ) ).toVar();
	const n0 = float( uNz_l( vec3( q.xy, z ).div( 12500. ).add( .3 ), 0. ).r ).toVar();
	const c = vec2( u.sub( vec2( mul( .022, H ).mul( H ), 0. ) ) ).toVar();
	const R_ = float( cbR0( H ) ).toVar();
	const rr = float( length( c ).div( R_ ) ).toVar();
	const st = float( smoothstep( 1.12, .35, rr.add( mul( .9, sub( .62, n0 ) ) ) ).mul( smoothstep( 0., .10, H ) ).mul( smoothstep( 9.9, 9.2, H ) ) ).toVar();

	If( true, () => {

		const o = vec3( vec3( c.sub( vec2( .3, 0. ) ), H.sub( 9.2 ) ).div( vec3( 3.0, 3.0, 1.55 ) ) ).toVar();
		st.assign( max( st, smoothstep( 1., .35, length( o ).add( mul( .5, sub( .62, n0 ) ) ) ) ) );

	} );

	Loop( 4, ( { i } ) => {

		const f = float( i ).toVar();
		const m = vec2( float( - 6.4 ).sub( mul( 2.6, f ) ), mul( 2.1, sin( f.mul( 2.3 ).add( .6 ) ) ) ).toVar();
		const T_ = float( sub( 6.4, mul( 1.45, f ) ) ).toVar(), R1 = float( sub( 3.2, mul( .34, f ) ) ).toVar();

		If( H.lessThan( T_.add( .6 ) ), () => {

			const a = float( length( u.sub( m ) ).div( R1 ) ).toVar();
			st.assign( max( st, smoothstep( 1.15, .30, a.add( mul( .8, sub( .62, n0 ) ) ) ).mul( smoothstep( T_.add( .5 ), T_.mul( .62 ), H ) ).mul( smoothstep( 0., .08, H ) ) ) );

		} );

	} );

	const o = float( 0. ).toVar();

	If( st.greaterThan( .01 ), () => {

		const n = float( uNz_l( vec3( q.xy, z.sub( uTm.mul( 7. ) ) ).div( 4100. ), 0. ).r ).toVar();

		If( dt.greaterThan( .02 ), () => {

			n.assign( n.mul( .70 ).add( mul( .30, mix( .56, uNz_l( vec3( q.y, z.sub( uTm.mul( 7. ) ), q.x ).div( 900. ), 0. ).r, dt ) ) ) );

		} ).Else( () => {

			n.assign( n.mul( .70 ).add( .168 ) );

		} );

		o.assign( smoothstep( 0., .24, st.sub( sub( 1., n ).mul( .86 ) ) ).mul( add( 1.2, mul( .8, smoothstep( 0., 6., H ) ) ) ) );

	} );

	return max( o, an );

}, { p: 'vec3', z: 'float', dt: 'float', return: 'float' } );

export const cbK = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const d = vec2( p.sub( uCb.xy ) ).toVar();
	const u = vec2( vec2( dot( d, cW ), dot( d, vec2( cW.y.negate(), cW.x ) ) ).mul( 1e-3 ) ).toVar();

	If( u.x.lessThan( - 20. ).or( u.x.greaterThan( 42. ) ).or( abs( u.y ).greaterThan( 25. ) ), () => {

		return 0.;

	} );

	return max( smoothstep( 6.8, 4.6, length( u ) ), mul( .62, smoothstep( 1., .55, cbA( u ) ) ) );

}, { p: 'vec2', return: 'float' } );

/* odbicie chmury burzowej w wodzie: przecięcie promienia z pionową płaszczyzną przez jej środek */

export const cbR = /*@__PURE__*/ Fn( ( [ P, v ] ) => {

	If( uCg.w.lessThanEqual( .02 ), () => {

		return 0.;

	} );

	const c = vec2( uCb.xy.sub( P.xy ) ).toVar();
	const lx = float( max( length( v.xy ), 1e-3 ) ).toVar();
	const e = vec2( v.xy.div( lx ) ).toVar();
	const al = float( dot( c, e ) ).toVar();

	If( al.lessThanEqual( 0. ), () => {

		return 0.;

	} );

	const d = vec2( e.mul( al ).sub( c ).mul( 1e-3 ) ).toVar();
	const H = float( P.z.add( v.z.div( lx ).mul( al ) ).sub( al.mul( al ).div( 12742000. ) ).sub( 2300. ).mul( 1e-3 ) ).toVar();
	const u = vec2( dot( d, cW ), dot( d, vec2( cW.y.negate(), cW.x ) ) ).toVar();
	const n = float( mul( .5, uD_l( vec2( u.x.div( 21. ).add( u.y.div( 13. ) ), H.div( 19. ) ), 6., 0. ).g.sub( .5 ) ) ).toVar();
	const t = float( smoothstep( 1., .8, length( u ).div( cbR0( H ) ).add( n ) ).mul( step( H, 10.2 ) ).mul( step( - 1.5, H ) ) ).toVar();

	If( H.lessThan( 0. ), () => {

		t.mulAssign( .5 );

	} );

	const k = vec2( u.div( max( length( u ), .01 ) ) ).toVar();
	const ex = float( div( 1., length( vec2( k.x.div( select( k.x.greaterThan( 0. ), 34., 9. ) ), k.y.div( 13. ) ) ) ) ).toVar();
	const a = float( mul( .6, smoothstep( 1., .7, length( u ).div( ex ).add( n ) ) ).mul( smoothstep( 7.6, 8.6, H.add( n ) ) ).mul( smoothstep( 10., 9.4, H ) ) ).toVar();

	return max( t, a ).mul( uCg.w );

}, { P: 'vec3', v: 'vec3', return: 'float' } );

/* wypiętrzone: gromady wież z kopułami, siatka 14 km, płyną z wiatrem; x, y: miejsce względem środka gromady [km], z: los, w: czy jest */

export const wzK0 = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const q = vec2( p.sub( uWv ).div( 14000. ) ).toVar();
	const c = vec2( floor( q ) ).toVar();
	const a = float( h2( c.add( 61. ) ) ).toVar(), b = float( h2( c.add( 97. ) ) ).toVar();

	return vec4( q.sub( c ).sub( .5 ).mul( 14. ).sub( vec2( b.sub( .5 ), fract( b.mul( 17.3 ) ).sub( .5 ) ).mul( 3.4 ) ), fract( a.mul( 31.7 ) ), step( a, .46 ) );

}, { p: 'vec2', return: 'vec4' } );

export const wzK = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const k = vec4( wzK0( p ) ).toVar();

	return k.w.mul( smoothstep( 4.4, 2.4, length( k.xy ) ) );

}, { p: 'vec2', return: 'float' } );

export const chK = /*@__PURE__*/ Fn( ( [ p ] ) => {

	If( uCy.w.greaterThan( .5 ), () => {

		return cyK( p );

	} );

	const k = float( 0. ).toVar();

	If( uCq.z.greaterThan( .01 ), () => {

		k.assign( chK0( p ) );

	} );

	If( uCq.w.greaterThan( .01 ), () => {

		k.assign( max( k, uCq.w.mul( wzK( p ) ) ) );

	} );

	If( uCg.x.greaterThan( .01 ), () => {

		k.assign( max( k, mul( .75, uCg.x ).mul( smoothstep( .45, .85, waK( p, 340., .36 ) ) ) ) );

	} );

	If( uCg.y.greaterThan( .01 ), () => {

		k.assign( max( k, mul( .92, uCg.y ).mul( smoothstep( .30, .75, waK( p, 2300., .62 ) ) ) ) );

	} );

	If( uCg.z.greaterThan( .01 ), () => {

		const q = vec3( soK( p ) ).toVar();
		k.assign( max( k, mul( .8, uCg.z ).mul( q.z ).mul( smoothstep( 1., .7, q.x ) ) ) );

	} );

	If( uCg.w.greaterThan( .01 ), () => {

		k.assign( max( k, uCg.w.mul( cbK( p ) ) ) );

	} );

	return k;

}, { p: 'vec2', return: 'float' } );

export const wzD = /*@__PURE__*/ Fn( ( [ p, z, dt ] ) => {

	const H = float( z.sub( 2350. ).mul( 1e-3 ) ).toVar();

	If( H.lessThanEqual( 0. ).or( H.greaterThanEqual( 6.4 ) ), () => {

		return 0.;

	} );

	const k = vec4( wzK0( p.xy ) ).toVar();

	If( k.w.lessThan( .5 ).or( length( k.xy ).greaterThan( 7. ) ), () => {

		return 0.;

	} );

	const q = vec3( p.sub( vec3( uWv.mul( 1.04 ), uTm.negate().mul( 5. ) ) ) ).toVar();
	const n0 = float( uNz_l( q.div( 11500. ), 0. ).r ).toVar();
	const st = float( 0. ).toVar();

	Loop( 5, ( { i } ) => {

		const f = float( i ).toVar();
		const g = float( fract( k.z.mul( add( 13.1, mul( 7.7, f ) ) ) ) ).toVar(), e = float( fract( k.z.mul( add( 29.3, mul( 5.1, f ) ) ) ) ).toVar();
		const ro = float( 0. ).toVar();

		If( f.greaterThan( .5 ), () => {

			ro.assign( add( 1.3, mul( 1.5, e ) ) );

		} );

		const an = float( f.mul( 1.7 ).add( mul( 6.28, k.z ) ) ).toVar();
		const d = vec2( k.xy.sub( ro.mul( vec2( cos( an ), sin( an ) ) ) ).sub( vec2( mul( .05, H ), 0. ) ) ).toVar();
		const T_ = float( add( 2.4, mul( 3.5, fract( k.z.mul( 7.9 ) ) ) ).mul( sub( 1., mul( .17, f ) ) ).mul( add( .8, mul( .3, g ) ) ) ).toVar(), R_ = float( add( 1.35, mul( .95, g ) ).mul( sub( 1., mul( .07, f ) ) ) ).toVar();

		If( H.greaterThan( T_.add( .5 ) ), () => {

			Continue();

		} );

		const x = float( length( vec3( d.div( add( 1., mul( .25, smoothstep( 1.2, 0., H ) ) ) ), max( H.sub( T_ ).add( R_ ), 0. ).mul( .9 ) ) ).div( R_ ) ).toVar();
		st.assign( max( st, smoothstep( 1.18, .30, x.add( mul( .85, sub( .62, n0 ) ) ) ) ) );

	} );

	If( st.lessThanEqual( .01 ), () => {

		return 0.;

	} );

	st.mulAssign( smoothstep( 0., .10, H ) );
	const n = float( uNz_l( q.div( 3300. ), 0. ).r ).toVar();

	If( dt.greaterThan( .02 ), () => {

		n.assign( n.mul( .68 ).add( mul( .32, mix( .56, uNz_l( q.yzx.div( 800. ), 0. ).r, dt ) ) ) );

	} ).Else( () => {

		n.assign( n.mul( .68 ).add( .179 ) );

	} );

	return smoothstep( 0., .24, st.sub( sub( 1., n ).mul( .92 ) ) ).mul( 1.5 );

}, { p: 'vec3', z: 'float', dt: 'float', return: 'float' } );

export const chD = /*@__PURE__*/ Fn( ( [ p, z, dt ] ) => {

	If( uCy.w.greaterThan( .5 ), () => {

		return cyD( p, z, dt );

	} );

	const o = float( 0. ).toVar();

	If( uCq.z.greaterThan( .01 ), () => {

		o.assign( chD0( p, z, dt ) );

	} );

	If( uCq.w.greaterThan( .01 ), () => {

		o.assign( max( o, uCq.w.mul( wzD( p, z, dt ) ) ) );

	} );

	If( uCg.x.greaterThan( .01 ), () => {

		o.assign( max( o, uCg.x.mul( .42 ).mul( waD( p, z, 340., 5150., 5480., .36, dt ) ) ) );

	} );

	If( uCg.y.greaterThan( .01 ), () => {

		o.assign( max( o, uCg.y.mul( .95 ).mul( waD( p, z, 2300., 2300., 3150., .62, dt ) ) ) );

	} );

	If( uCg.z.greaterThan( .01 ), () => {

		o.assign( max( o, uCg.z.mul( soD( p.xy, z ) ) ) );

	} );

	If( uCg.w.greaterThan( .01 ), () => {

		o.assign( max( o, uCg.w.mul( cbD( p, z, dt ) ) ) );

	} );

	return o;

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
