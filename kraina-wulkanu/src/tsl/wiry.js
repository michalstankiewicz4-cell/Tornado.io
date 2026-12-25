/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec2, sin, cos, If, add, mul, pow, mix, smoothstep, float, vec3, clamp, length, log, div, step, max, exp, sub, min, struct, vec4, dot, sqrt, abs, bool, Loop, Break, Continue, normalize, fract } from 'three/tsl';
import { uNz_l, uO, uOv, uKs, uBo, uWn, uWa0, uWb0, uWc0, uWe0, uWa1, uWb1, uWc1, uWe1, uWa2, uWb2, uWc2, uWe2, uTm, uVP, uPix, uRes } from '../dane.js';
import { sunT, irr, phM, PI } from './atmosfera.js';
import { sunSh } from './swiatlo.js';
import { h2 } from './szum.js';


export const wO = /*@__PURE__*/ Fn( ( [ s, b, c ] ) => {

	return c.xy.mul( s ).mul( s ).add( c.z.mul( s ).mul( vec2( sin( s.mul( 5.1 ).add( c.w.mul( .31 ) ).add( b.w.mul( 3. ) ) ), cos( s.mul( 4.3 ).sub( c.w.mul( .27 ) ).add( b.w ) ) ) ) ).sub( c.z.mul( s ).mul( vec2( sin( b.w.mul( 3. ) ), cos( b.w ) ) ) );

}, { s: 'float', b: 'vec4', c: 'vec4', return: 'vec2' } );

export const wR = /*@__PURE__*/ Fn( ( [ s, b ] ) => {

	If( b.z.lessThan( 1.5 ), () => {

		return b.x.mul( add( .50, mul( 1.15, pow( s, .75 ) ) ) );

	} );

	return mix( b.x, b.y, pow( s, 2.1 ) ).add( b.y.mul( 1.5 ).mul( smoothstep( .80, 1.03, s ) ).mul( smoothstep( .80, 1.03, s ) ) );

}, { s: 'float', b: 'vec4', return: 'float' } );

/* x pyl, y skroplona para, z najblizszy krok */

export const wD = /*@__PURE__*/ Fn( ( [ p, z, a, b, c, e ] ) => {

	const h = float( z.sub( a.z ) ).toVar();

	If( h.lessThan( - 6. ).or( h.greaterThan( a.w.mul( 1.04 ) ) ), () => {

		return vec3( 0., 0., a.w.mul( .03 ) );

	} );

	const s = float( clamp( h.div( a.w ), 0., 1.02 ) ).toVar();
	const q = vec2( p.xy.sub( a.xy ).sub( wO( s, b, c ) ) ).toVar();
	const rr = float( length( q ) ).toVar(), Ro = float( wR( s, b ) ).toVar();
	const an = float( e.y.add( mul( 1.9, log( rr.div( Ro ).add( .18 ) ) ) ).sub( h.div( Ro.mul( 5. ).add( 30. ) ) ) ).toVar();
	const u = vec2( vec2( q.x.mul( cos( an ) ).add( q.y.mul( sin( an ) ) ), q.y.mul( cos( an ) ).sub( q.x.mul( sin( an ) ) ) ).div( Ro ) ).toVar();
	const up = float( c.w.mul( div( 6., Ro.add( 4. ) ) ) ).toVar();
	const n = float( uNz_l( vec3( u.mul( .17 ), h.div( Ro.mul( 9. ) ).sub( up.mul( .12 ) ).add( b.w ) ), 0. ).r ).toVar(), n2 = float( uNz_l( vec3( u.mul( .43 ).add( .3 ), h.div( Ro.mul( 3.6 ) ).sub( up.mul( .31 ) ) ), 0. ).r ).toVar();
	n.assign( clamp( n.sub( .5 ).mul( 1.9 ).add( .5 ), 0., 1. ) );
	n2.assign( clamp( n2.sub( .5 ).mul( 1.9 ).add( .5 ), 0., 1. ) );
	const g_ = float( mix( 1., .55, step( 1.5, b.z ).mul( step( b.z, 2.5 ) ) ) ).toVar();
	const x = float( rr.div( Ro.mul( mix( 1., add( .52, mul( .62, n ) ).add( mul( .36, n2 ) ), g_ ) ) ) ).toVar();
	const stp = float( max( rr.sub( Ro.mul( 1.5 ) ), Ro.mul( .16 ) ) ).toVar();

	If( b.z.lessThan( 1.5 ), () => {

		const x1 = float( x.sub( .82 ).div( .40 ) ).toVar();
		const d = float( exp( x1.negate().mul( x1 ) ).add( mul( .20, smoothstep( 1.05, .2, x ) ) ).mul( sub( 1., smoothstep( .30, 1., s ) ) ).mul( smoothstep( .18, .62, n.mul( .55 ).add( n2.mul( .45 ) ).add( mul( .12, sub( 1., s ) ) ) ) ) ).toVar();
		const hb = float( max( h, 0. ).div( b.x.mul( 1.5 ) ) ).toVar();
		d.assign( d.mul( add( .45, mul( 1.1, n2 ).mul( n ) ) ).add( mul( .8, exp( hb.negate().mul( 1.4 ) ) ).mul( smoothstep( 3.6, .7, rr.div( b.x ) ) ).mul( smoothstep( .34, .72, n2 ) ) ) );

		return vec3( d.mul( e.x ).mul( smoothstep( - 3., 1., h ) ), 0., min( stp, Ro.mul( .5 ).add( rr.mul( .35 ) ) ) );

	} );

	const tip = float( smoothstep( - .03, .10, s.sub( sub( 1., min( e.x.mul( 1.25 ), 1.12 ) ) ) ) ).toVar();
	const cd = float( smoothstep( 1.10, .72, x ).mul( tip ).mul( add( .72, mul( .28, n2 ) ) ) ).toVar();
	const hd = float( mix( 70., 230., step( 2.5, b.z ) ).mul( add( .6, mul( .4, e.x ) ) ) ).toVar();
	const R1 = float( b.x.mul( mix( 1.5, 1.25, step( 2.5, b.z ) ) ).add( h.mul( .34 ) ).add( hd.mul( .30 ) ) ).toVar();
	const y = float( rr.div( R1.mul( add( .75, mul( .5, n ) ) ) ) ).toVar();
	const dd = float( exp( max( h, 0. ).negate().div( hd ) ).mul( smoothstep( 1.7, .55, y ) ).mul( smoothstep( .20, .62, n.mul( .4 ).add( n2.mul( .6 ) ) ) ).mul( smoothstep( .12, .55, e.x ) ) ).toVar();

	If( b.z.greaterThan( 2.5 ), () => {

		const ro = float( length( p.xy.sub( a.xy ).sub( wO( 1., b, c ) ) ) ).toVar();
		const zn = float( h.sub( a.w.mul( sub( .985, mul( .13, smoothstep( 1000., 300., ro ) ) ) ) ).add( mul( 420., uNz_l( vec3( p.xy.div( 1900. ).add( e.y.mul( .004 ) ), z.div( 900. ) ), 0. ).r.sub( .5 ) ) ) ).toVar();
		cd.assign( max( cd, mul( .55, smoothstep( - 40., 160., zn ) ).mul( smoothstep( 1250., 650., ro.add( mul( 500., n.sub( .5 ) ) ) ) ).mul( smoothstep( .0, .5, e.x ) ) ) );

		If( h.greaterThan( a.w.mul( .80 ) ), () => {

			stp.assign( min( stp, 70. ) );

		} );

	} );

	stp.assign( min( stp, max( rr.sub( R1.mul( 1.6 ) ), R1.mul( .16 ) ) ) );

	return vec3( dd.mul( smoothstep( - 3., 1., h ) ), cd, max( stp, b.x.mul( .14 ) ) );

}, { p: 'vec3', z: 'float', a: 'vec4', b: 'vec4', c: 'vec4', e: 'vec4', return: 'vec3' } );

export const Wm = struct( {
	c: 'vec4',
	t: 'float'
}, 'Wm' );

export const wM = /*@__PURE__*/ Fn( ( [ d, ds, jt, a, b, c, e ] ) => {

	const r_ = Wm().toVar();
	r_.get( 'c' ).assign( vec4( 0. ) );
	r_.get( 't' ).assign( ds );

	If( e.x.lessThanEqual( .001 ), () => {

		return r_;

	} );

	const oc = vec2( uO.xy.sub( a.xy ).sub( c.xy.mul( .45 ) ) ).toVar();
	const A = float( max( dot( d.xy, d.xy ), 1e-6 ) ).toVar(), B = float( dot( oc, d.xy ) ).toVar(), C = float( dot( oc, oc ).sub( e.w.mul( e.w ) ) ).toVar();
	const D = float( B.mul( B ).sub( A.mul( C ) ) ).toVar();

	If( D.lessThanEqual( 0. ), () => {

		return r_;

	} );

	D.assign( sqrt( D ) );
	const t0 = float( max( B.negate().sub( D ).div( A ), 0. ) ).toVar(), t1 = float( min( B.negate().add( D ).div( A ), ds ) ).toVar();
	const zz = float( d.z ).toVar();

	If( abs( zz ).lessThan( 1e-4 ), () => {

		zz.assign( 1e-4 );

	} );

	const za = float( a.z.sub( 8. ).sub( uO.z ).div( zz ) ).toVar(), zb = float( a.z.add( a.w.mul( 1.04 ) ).sub( uO.z ).div( zz ) ).toVar();
	t0.assign( max( t0, min( za, zb ) ) );
	t1.assign( min( t1, max( za, zb ) ) );

	If( t1.lessThanEqual( t0 ), () => {

		return r_;

	} );

	const E = vec3( sunT( a.z.add( 200. ) ).mul( sunSh( vec3( a.xy.add( c.xy.mul( .3 ) ), a.z.add( 30. ).add( a.w.mul( step( b.z, 1.5 ) ) ) ) ) ) ).toVar(), I = vec3( irr( a.z.add( 150. ) ).mul( mix( .30, .15, uOv ) ).add( vec3( .002, .003, .0045 ) ) ).toVar();
	const mu = float( dot( d, uKs ) ).toVar();
	const pf = float( add( .10, mul( .24, min( phM( mu ), 2.5 ) ) ) ).toVar();
	const cp = vec3( mix( mix( vec3( .60, .43, .27 ), vec3( .34, .265, .20 ), step( 1.5, b.z ) ), vec3( .88, .92, .95 ), e.z ) ).toVar();
	const sd = float( div( .55, b.x ) ).toVar();

	If( b.z.greaterThan( 1.5 ), () => {

		sd.assign( mix( .030, .0085, step( 2.5, b.z ) ) );

	} );

	const sc = float( mix( .050, .0135, step( 2.5, b.z ) ) ).toVar();
	const mi = float( t1.sub( t0 ).div( 70. ) ).toVar();
	const T = float( 1. ).toVar(), wt = float( 0. ).toVar();
	const L = vec3( 0. ).toVar();
	const t = float( t0 ).toVar();
	const f = bool( true ).toVar();

	Loop( 88, () => {

		If( t.greaterThanEqual( t1 ).or( T.lessThan( .02 ) ), () => {

			Break();

		} );

		const p = vec3( uO.add( d.mul( t ) ) ).toVar();
		const z = float( p.z.add( dot( d.xy, d.xy ).mul( t ).mul( t ).div( 12742000. ) ) ).toVar();
		const q = vec3( wD( p, z, a, b, c, e ) ).toVar();
		const dt = float( clamp( q.z.mul( .62 ), mi.mul( .55 ), max( mi.mul( 6. ), 40. ) ) ).toVar();

		If( f, () => {

			t.addAssign( dt.mul( jt ) );
			f.assign( false );
			Continue();

		} );

		const s = float( q.x.mul( sd ).add( q.y.mul( sc ) ) ).toVar();

		If( s.greaterThan( 1e-5 ), () => {

			const Ro = float( wR( clamp( z.sub( a.z ).div( a.w ), 0., 1. ), b ) ).toVar();
			const k = vec3( wD( p.add( uKs.mul( Ro ).mul( .8 ) ), z.add( uKs.z.mul( Ro ).mul( .8 ) ), a, b, c, e ) ).toVar();
			const ta = float( k.x.mul( sd ).add( k.y.mul( sc ) ).mul( Ro ).mul( 1.1 ) ).toVar();
			const al = vec3( mix( mix( vec3( .62, .63, .65 ), vec3( .50, .49, .48 ), step( 2.5, b.z ).mul( sub( 1., mul( .5, clamp( z.sub( a.z ).div( a.w ), 0., 1. ) ) ) ) ), cp, q.x.mul( sd ).div( s ) ) ).toVar();
			const S = vec3( al.mul( E.mul( exp( ta.negate() ).mul( pf ).add( mul( .07, exp( ta.negate().mul( .2 ) ) ) ) ).add( I.mul( mix( .62, 1., clamp( z.sub( a.z ).div( a.w ), 0., 1. ) ) ).mul( add( .6, mul( .4, exp( ta.negate().mul( .5 ) ) ) ) ) ) ) ).toVar();

			If( uBo.w.greaterThan( 0. ), () => {

				const gb = float( length( p.sub( uBo.xyz ) ) ).toVar();
				S.addAssign( vec3( .55, .64, 1. ).mul( uBo.w ).mul( exp( gb.negate().div( 2600. ) ) ).mul( .5 ) );

			} );

			const tr = float( exp( s.negate().mul( dt ) ) ).toVar();
			L.addAssign( T.mul( S ).mul( sub( 1., tr ) ) );
			wt.addAssign( T.mul( sub( 1., tr ) ).mul( t ) );
			T.mulAssign( tr );

		} );

		t.addAssign( dt );

	} );

	const al_ = float( sub( 1., T ) ).toVar();

	If( al_.greaterThan( .001 ), () => {

		r_.get( 't' ).assign( wt.div( al_ ) );

	} );

	r_.get( 'c' ).assign( vec4( L, al_ ) );

	return r_;

}, { d: 'vec3', ds: 'float', jt: 'float', a: 'vec4', b: 'vec4', c: 'vec4', e: 'vec4', return: 'Wm' } );

/* cien slupa pylu na ziemi */

export const wS = /*@__PURE__*/ Fn( ( [ p, a, b, c, e ] ) => {

	If( e.x.lessThanEqual( .001 ).or( b.z.greaterThan( 1.5 ) ).or( uKs.z.lessThan( .03 ) ), () => {

		return 1.;

	} );

	const k = vec2( normalize( uKs.xy.add( vec2( 1e-5, 0. ) ) ) ).toVar();
	const q = vec2( a.xy.sub( p.xy ) ).toVar();
	const l = float( dot( q, k ) ).toVar();

	If( l.lessThan( b.y.negate().mul( 2. ) ), () => {

		return 1.;

	} );

	const h = float( p.z.add( l.mul( uKs.z ).div( max( length( uKs.xy ), 1e-3 ) ) ).sub( a.z ) ).toVar();
	const s = float( clamp( h.div( a.w ), 0., 1. ) ).toVar();
	const q2 = vec2( q.add( wO( s, b, c ) ) ).toVar();
	const x = float( abs( q2.x.mul( k.y ).sub( q2.y.mul( k.x ) ) ).div( wR( s, b ) ) ).toVar();

	return sub( 1., mul( .42, e.x ).mul( smoothstep( 1.5, .4, x ) ).mul( sub( 1., smoothstep( .35, .9, s ) ) ).mul( smoothstep( - 4., 2., h ) ) );

}, { p: 'vec3', a: 'vec4', b: 'vec4', c: 'vec4', e: 'vec4', return: 'float' } );

export const wirSh = /*@__PURE__*/ Fn( ( [ p ] ) => {

	If( uWn.x.lessThanEqual( 0. ), () => {

		return 1.;

	} );

	return wS( p, uWa0, uWb0, uWc0, uWe0 ).mul( wS( p, uWa1, uWb1, uWc1, uWe1 ) ).mul( wS( p, uWa2, uWb2, uWc2, uWe2 ) );

}, { p: 'vec3', return: 'float' } );

/* szczatki: grudy ziemi i kamienie unoszone wokol leja */

export const Sv = struct( {
	kl: 'vec4',
	Q: 'vec2',
	a: 'float'
}, 'Sv' );

export const szczV = /*@__PURE__*/ Fn( ( [ iid, q ] ) => {

	const r_ = Sv().toVar();
	r_.get( 'kl' ).assign( vec4( 2., 2., 2., 1. ) );
	r_.get( 'Q' ).assign( q );
	r_.get( 'a' ).assign( 0. );

	If( uWb0.z.lessThan( 1.5 ).or( uWe0.x.lessThan( .3 ) ).or( uWe0.z.greaterThan( .5 ) ), () => {

		return r_;

	} );

	const i = float( iid ).toVar();
	const a = float( h2( vec2( i, 3. ) ) ).toVar(), b = float( h2( vec2( i, 19. ) ) ).toVar(), c = float( h2( vec2( i, 43. ) ) ).toVar(), e = float( h2( vec2( i, 71. ) ) ).toVar();
	const bg = float( step( 2.5, uWb0.z ) ).toVar();

	If( bg.lessThan( .5 ).and( iid.greaterThan( 200 ) ), () => {

		return r_;

	} );

	const hm = float( mix( 60., 260., bg ).mul( add( .15, c.mul( c ) ) ) ).toVar();
	const T = float( add( 4., mul( 7., b ) ) ).toVar();
	const ph = float( fract( uTm.div( T ).add( e ) ) ).toVar();
	const h = float( hm.mul( 4. ).mul( ph ).mul( sub( 1., ph ) ) ).toVar();
	const s = float( h.div( uWa0.w ) ).toVar();
	const R_ = float( wR( clamp( s, 0., 1. ), uWb0 ).mul( add( 1.15, mul( 1.7, a ) ) ).add( h.mul( .25 ) ) ).toVar();
	const an = float( a.mul( 40. ).add( uWe0.y.mul( pow( wR( 0., uWb0 ).mul( 1.4 ).div( R_ ), 1.3 ) ).mul( .9 ) ).add( e.mul( 6.28 ) ) ).toVar();
	const p = vec2( uWa0.xy.add( wO( clamp( s, 0., 1. ), uWb0, uWc0 ) ).add( R_.mul( vec2( cos( an ), sin( an ) ) ) ) ).toVar();
	const g = vec4( uVP.mul( vec4( vec3( p, uWa0.z.add( h ).add( .4 ) ).sub( uO ), 1. ) ) ).toVar();

	If( g.w.lessThan( 1. ), () => {

		return r_;

	} );

	const sz = float( add( .06, mul( .42, pow( b, 4. ) ).mul( mix( .5, 1., bg ) ) ) ).toVar();
	const px = float( max( sz.div( g.w.mul( uPix ) ), .7 ) ).toVar();
	r_.get( 'kl' ).assign( vec4( g.xy.add( q.mul( vec2( px.mul( add( .7, mul( .6, c ) ) ), px ) ).div( uRes ).mul( 2. ).mul( g.w ) ), g.z, g.w ) );
	r_.get( 'a' ).assign( min( sz.div( g.w.mul( uPix ).mul( .7 ) ), 1. ) );

	return r_;

}, { iid: 'int', q: 'vec2', return: 'Sv' } );

export const szczF = /*@__PURE__*/ Fn( ( [ Q, a ] ) => {

	If( dot( Q, Q ).greaterThan( 1. ), () => {

		return vec4( 0. );

	} );

	return vec4( vec3( .16, .115, .08 ).div( PI ).mul( irr( uWa0.z ).add( sunT( uWa0.z ).mul( .15 ) ) ), a.mul( .9 ) );

}, { Q: 'vec2', a: 'float', return: 'vec4' } );
